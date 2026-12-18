# Deployment SOP: Azure Pipelines to Kubernetes

How the Campus IT Readiness Map gets from GitHub to the Kubernetes cluster, how to set it up the first time, and what to do on a normal day, when something breaks, and when data needs restoring.

| | |
|---|---|
| Pipeline file | `deploy/azure-pipelines/azure-pipelines.yml` |
| Kubernetes files | `deploy/k8s/` (Kustomize) |
| Image | built from the repo's `Dockerfile` (front end + Python API in one container, port 8000) |
| Namespace | `campus-map` |
| User | the container runs as user and group id **1001** (set in the `Dockerfile` and the pod's `securityContext`) |
| Data | one volume (`campus-map-data`) mounted at `/data`: `demomap/`, `demosop/`, `demologo/`, `.changes/` |

## 1. How it works

Every push to `main` or `rewrite-phase-1-2` runs three stages:

1. **Test**: TypeScript check, Vitest, front-end build, browser smoke test, backend pytest, and the server checks in a browser (the same as GitHub Actions CI).
2. **Build image**: builds the Dockerfile, pushes `<registry>/campus-map:<build id>` (plus a tag with the branch name), and renders the Kubernetes files with that exact image into a `manifests` artifact.
3. **Deploy**: waits for approval on the `campus-map-prod` environment, then creates the namespace, the registry pull secret, applies the manifests, and waits up to 5 minutes for the new pod to be healthy.

Pull requests to `main` run **Test** only.

The app runs as **exactly one pod** (`replicas: 1`, `strategy: Recreate`). Phase 2 keeps its data in files on one volume, and two copies would overwrite each other. A deploy therefore has a short outage (usually under a minute) while the old pod stops and the new one starts. This changes when MariaDB replaces the folders.

```
GitHub push ─► Test ─► Build image ─► (approval) ─► Deploy
                         │                             │
                         └─► registry: campus-map:123  └─► namespace campus-map
                                                           Deployment (1 pod) ─ PVC /data
                                                           Service :80 ─► pod :8000
                                                           Ingress (HTTPS, campus only)
```

## 2. What you need before starting

- [ ] A Kubernetes cluster (1.27 or newer) and someone who can create a namespace in it.
- [ ] A default **storage class** that gives `ReadWriteOnce` volumes (`kubectl get storageclass`).
- [ ] An **ingress controller** (`kubectl get ingressclass`), or a Gateway API gateway run by campus IT. Note that the community ingress-nginx controller was retired in March 2026; if your cluster still uses it, talk to campus IT about their replacement.
- [ ] A **DNS name** for the app (for example `campus-map.<campus>.edu`) and a TLS certificate for it, or cert-manager in the cluster.
- [ ] A **container registry** (Azure Container Registry or another one) the cluster can pull from.
- [ ] An **Azure DevOps project** with permission to create pipelines, service connections and environments.
- [ ] If the cluster is only reachable on the campus network: a **self-hosted Azure Pipelines agent** inside that network.

## 3. One-time setup

### 3.1 Fill in the Kubernetes files

Edit these in `deploy/k8s/` and commit them:

| File | Change |
|---|---|
| `ingress.yaml` | `ingressClassName` to your controller's class; `campus-map.example.edu` (twice) to your DNS name; `secretName` to your TLS secret, or uncomment the cert-manager annotation with your issuer |
| `configmap.yaml` | `CAMPUS_OWNER` to the name every change should be recorded under (until SSO) |
| `pvc.yaml` | `storageClassName` if you don't want the default; size if 2 GiB is not enough for logos |
| `kustomization.yaml` | if the cluster uses Gateway API: replace `ingress.yaml` with `optional/httproute.yaml`, and fill in that file's `parentRefs` and hostname |

Check the result renders: `kubectl kustomize deploy/k8s`.

### 3.2 Campus-only access

Until SSO sign-in (phase 3) the app has **no login**: anyone who reaches the URL can edit every map. Do at least one of these before the first deploy:

- Use an ingress controller or gateway that is only reachable from the campus network (an internal load balancer IP), or
- Add your controller's source-IP allowlist for the campus ranges to `ingress.yaml` (the annotation name depends on the controller; ask campus IT), or
- Put the app behind campus IT's existing VPN-only or SSO-protected reverse proxy.

After deploying, check from **off campus** (for example a phone on mobile data) that the URL does not load.

### 3.3 Registry and TLS

- Create the registry (for ACR: `az acr create -n <name> -g <group> --sku Basic`).
- If the cluster is AKS, attaching the registry (`az aks update -n <cluster> -g <group> --attach-acr <name>`) lets it pull without a secret. The pipeline creates a pull secret anyway, which is harmless.
- If you manage the certificate yourself: `kubectl create namespace campus-map`, then `kubectl -n campus-map create secret tls campus-map-tls --cert=cert.pem --key=key.pem`.

### 3.4 Azure DevOps: service connections

In **Project settings > Service connections > New service connection**:

1. **GitHub**: so Azure Pipelines can read `hltsai9/campus-it-readiness-map` (the repo is private; install the Azure Pipelines GitHub app on it when asked).
2. **Docker Registry**, named `campus-map-registry`: choose Azure Container Registry, or Others for any other registry with a login and password/token.
3. **Kubernetes**, named `campus-map-k8s`: choose **KubeConfig** or **Service Account** for an on-campus cluster. For AKS, see the note below.

For AKS: Kubernetes 1.24 and newer no longer create long-lived tokens by default, so the Kubernetes service connection's "Azure Subscription" option can fail. Use **KubeConfig** or **Service Account**, or switch the two `KubernetesManifest@1` steps in the pipeline to `connectionType: azureResourceManager` with `azureSubscriptionConnection`, `azureResourceGroup` and `kubernetesCluster`.

The service account behind `campus-map-k8s` needs to create the `campus-map` namespace on the first run, and after that manage Deployments, Services, ConfigMaps, Secrets, PVCs and Ingresses in it. If you'd rather not give it namespace-create rights, create the namespace by hand (`kubectl apply -f deploy/k8s/namespace.yaml`) and scope the account to that namespace.

### 3.5 Azure DevOps: environment and approval

1. **Pipelines > Environments > New environment**, name `campus-map-prod`, resource **None**.
2. Open it, **⋯ > Approvals and checks > Approvals**, add yourself (and anyone else who should approve).
3. Optional: **Branch control** check allowing only `refs/heads/main` (and `refs/heads/rewrite-phase-1-2` until it is merged).

### 3.6 Azure DevOps: the pipeline

1. **Pipelines > New pipeline > GitHub**, pick the repo, then **Existing Azure Pipelines YAML file**, branch `rewrite-phase-1-2` (or `main` once merged), path `/deploy/azure-pipelines/azure-pipelines.yml`.
2. Before saving, edit the `variables` block if your names differ from the defaults: `dockerRegistryServiceConnection`, `containerRegistry` (the registry's login server, for example `myregistry.azurecr.io`), `kubernetesServiceConnection`, `environmentName`.
3. If the cluster is on the campus network, set the `deployPool` parameter's default to your self-hosted agent pool name. The Test and Build stages still run on Microsoft-hosted agents.
4. **Save** (not run yet), then commit any changes to the YAML back to the repo.
5. The first run asks you to **Permit** the pipeline to use each service connection and the environment. Click Permit on each.

## 4. First deploy

1. Run the pipeline (**Run pipeline**, branch `rewrite-phase-1-2` or `main`).
2. Watch **Test** and **Build image** go green. The Dockerfile had not been built before this pipeline, so if Build fails, the log shows which Dockerfile step broke.
3. Approve the **Deploy** stage.
4. Check it:
   ```sh
   kubectl -n campus-map get pods,svc,ingress,pvc
   kubectl -n campus-map logs deploy/campus-map
   curl -s https://<your DNS name>/api/health
   ```
   Health should answer `{"ok":true,"storage":"folders","user":"<CAMPUS_OWNER>",...}`.
5. Open the URL in a browser. The three demo maps show (an empty volume gets the demo folders on first start). Make a small edit, reload, and check it stayed. The button next to **Display** should say saved.
6. Check off-campus access is blocked (section 3.2).
7. If you had maps in your browser from the old standalone page, open the server panel and use **Move my browser data to the server**.

## 5. Normal changes

- Merge or push to `main` (or `rewrite-phase-1-2`). The pipeline tests, builds, and waits for your approval.
- Approve **Deploy** when it's a good time: there is a short outage while the pod restarts.
- Changing only settings (`configmap.yaml`): Kubernetes doesn't restart the pod for a ConfigMap change on its own. After the deploy, run `kubectl -n campus-map rollout restart deploy/campus-map`.
- Map data is **not** in the image. Deploying never overwrites maps, templates or logos on the volume, even if `demomap/` in the repo changed. To push new demo files to the server, use the app's Import, or copy them in (section 7).

## 6. Rollback

Pick one:

- **Re-run an older pipeline run's Deploy stage**: open the last good run, **Deploy > Rerun stage**. It deploys that run's image and manifests.
- **kubectl**: `kubectl -n campus-map rollout undo deploy/campus-map` (goes back one version; `rollout history` lists them).

Then confirm with `kubectl -n campus-map rollout status deploy/campus-map` and `/api/health`.

A rollback changes the code only. To undo a bad **data** edit, use the change history and **Undo** in the app.

## 7. Data: backup, restore, copy

All data is on the `campus-map-data` volume. The campus database replicas don't cover it yet (that starts with MariaDB), so back it up.

- **Backup** (run regularly, for example weekly, and before risky changes):
  ```sh
  POD=$(kubectl -n campus-map get pod -l app.kubernetes.io/name=campus-map -o name | head -1)
  kubectl -n campus-map exec "$POD" -- tar czf - -C /data . > campus-map-data-$(date +%F).tgz
  ```
  If the storage class supports volume snapshots, a `VolumeSnapshot` of `campus-map-data` works too.
- **Restore**: copy the backup into the running pod (it must be running to copy into it), then restart it so it reloads the files:
  ```sh
  kubectl -n campus-map exec -i "$POD" -- tar xzf - -C /data < campus-map-data-YYYY-MM-DD.tgz
  kubectl -n campus-map rollout restart deploy/campus-map
  ```
- **Copy one file in** (for example a new demo map), then add it to that folder's `index.json`:
  ```sh
  kubectl -n campus-map cp demomap/new-map.json "${POD#pod/}":/data/demomap/new-map.json
  ```

Deleting the namespace or the PVC deletes the data (unless the storage class's reclaim policy is Retain). Take a backup first.

## 8. Troubleshooting

| Symptom | Check |
|---|---|
| Deploy stage waits forever | It's waiting for approval on `campus-map-prod`, or for **Permit** on a resource (first run). |
| Deploy can't reach the cluster | The cluster is on the campus network: set `deployPool` to a self-hosted agent inside it. |
| Pod stuck in `ImagePullBackOff` | `kubectl -n campus-map describe pod`: wrong `containerRegistry` value, or the cluster can't reach the registry. Check the `campus-map-registry` secret exists in the namespace. |
| Pod stuck in `Pending` | `kubectl -n campus-map describe pvc campus-map-data`: no default storage class, or no `ReadWriteOnce` volumes available. |
| Pod restarts, log shows `Permission denied` under `/data` | The volume doesn't honor `fsGroup` (common with NFS). Ask for a block-storage class, or have the NFS export owned by uid/gid 1001. |
| Rollout times out after 5 minutes | `kubectl -n campus-map logs deploy/campus-map --previous`: the app failed to start. Roll back (section 6). |
| Site loads but shows a 404 or the wrong site | Ingress host or class is wrong: `kubectl -n campus-map describe ingress campus-map`. |
| Edits don't save | `/api/health` from the browser's network; the server panel next to Display shows the error. |
| New demo maps from the repo don't show | Expected: data lives on the volume, not in the image (section 5). |
| Two pods running at once | Someone scaled it. Set it back: `kubectl -n campus-map scale deploy/campus-map --replicas=1`. |

## 9. What changes later

- **MariaDB (after phase 2)**: data moves from the volume to the campus database. The PVC, `Recreate` and the one-pod limit can then go, the pipeline gets a database secret, and backups come from campus IT's replicas.
- **SSO (phase 3)**: sign-in through the campus identity provider. After that the app no longer needs to be campus-only at the network level, and `CAMPUS_OWNER` goes away.
