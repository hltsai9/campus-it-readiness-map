// three.js for the Realistic 3D look, at the same version (r147) the design loaded.
// The design reached it as the global THREE with RoomEnvironment attached; this gives the same shape.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const THREE_NS = { ...THREE, RoomEnvironment };
