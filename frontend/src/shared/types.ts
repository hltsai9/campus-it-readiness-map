// Friendly names for the types generated from the server's schema (api.ts).
import type { components } from './api';

type S = components['schemas'];
export type ApiAppData = S['AppData'];
export type ApiCampusMap = S['CampusMap'];
export type ApiTemplate = S['Template'];
export type ApiPurchaseOrder = S['PurchaseOrder'];
export type ApiPhase = S['Phase'];
export type ApiBuilding = S['Building'];
export type ApiChange = S['ChangeEntry'];
export type ApiHealth = S['Health'];
export type ApiLogo = S['LogoItem'];
export type ApiSaveResult = S['SaveResult'];
export type ApiImportResult = S['ImportResult'];
