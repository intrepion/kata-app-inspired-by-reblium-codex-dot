// Types for the subset of the checked-in Three.js ESM bundle that Strandloom uses.
// The JavaScript bundle and adjacent core module are the only runtime inputs.
export const SRGBColorSpace: string;
export const ACESFilmicToneMapping: number;
export const DoubleSide: number;
export class Quaternion { readonly isQuaternion: true }
export class Vector3 {
  constructor(x?: number, y?: number, z?: number);
  x: number; y: number; z: number;
  set(x:number,y:number,z:number): this;
  fromArray(values:ArrayLike<number>): this;
  toArray(): [number,number,number];
  copy(v:Vector3): this; sub(v:Vector3): this; add(v:Vector3): this;
  crossVectors(a:Vector3,b:Vector3): this; normalize(): this;
  dot(v:Vector3): number; project(camera:PerspectiveCamera): this;
  applyQuaternion(q:Quaternion): this; multiplyScalar(n:number): this;
}
export class Object3D { position:Vector3; scale:Vector3; quaternion:Quaternion; add(...objects:Object3D[]):this; remove(...objects:Object3D[]):this }
export class Group extends Object3D {}
export class Scene extends Object3D {}
export class PerspectiveCamera extends Object3D {
  constructor(fov:number,aspect:number,near:number,far:number);
  aspect:number; updateProjectionMatrix():void; lookAt(target:Vector3):void; updateMatrixWorld():void;
}
export class WebGLRenderer {
  constructor(options:{canvas: HTMLCanvasElement; antialias?:boolean; preserveDrawingBuffer?:boolean});
  outputColorSpace:string; toneMapping:number; toneMappingExposure:number;
  setPixelRatio(r:number):void; setClearColor(color:number):void;
  setSize(w:number,h:number,updateStyle?:boolean):void; render(scene:Scene,camera:PerspectiveCamera):void;
}
export class BufferGeometry {
  attributes:Record<string,Float32BufferAttribute>;
  setAttribute(name:string,attribute:Float32BufferAttribute):this; setIndex(indices:number[]):this;
  computeVertexNormals():void; dispose():void;
}
export class Float32BufferAttribute {
  constructor(values:ArrayLike<number>,itemSize:number);
  count:number; getX(index:number):number; getY(index:number):number; setX(index:number,v:number):this;
}
export class SphereGeometry extends BufferGeometry {constructor(radius:number,widthSegments:number,heightSegments:number)}
export class CylinderGeometry extends BufferGeometry {constructor(radiusTop:number,radiusBottom:number,height:number,radialSegments:number)}
export class MeshStandardMaterial {
  constructor(options:{color?:number|string;roughness?:number;metalness?:number;vertexColors?:boolean;side?:number});
  dispose():void;
}
export class Mesh extends Object3D {constructor(geometry:BufferGeometry,material:MeshStandardMaterial); geometry:BufferGeometry;material:MeshStandardMaterial}
export class HemisphereLight extends Object3D {constructor(sky:number,ground:number,intensity:number)}
export class DirectionalLight extends Object3D {constructor(color:number,intensity:number)}
export class Color { constructor(color:string); r:number;g:number;b:number;clone():Color;lerp(other:Color,amount:number):this;multiplyScalar(amount:number):this }
