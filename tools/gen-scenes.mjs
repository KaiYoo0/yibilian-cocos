/**
 * 只维护 HomeScene：Canvas 上挂压缩 UUID 的 HomeScene（编辑器可识别）。
 * Map/Match 由运行时 AppRoot.addComponent 切换，不再 loadScene。
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const scenesDir = path.join(root, 'assets/scenes');

/** 与编译产物 _RF.push 一致的压缩 ID */
const HOME_SCRIPT_COMPRESSED = '67dd7wXwmVNfZhczR9nhC8Q';
const HOME_SCENE_UUID = '30cb4195-2f14-4765-8e78-e0fc1c62d999';

function writeNoBom(file, text) {
  fs.writeFileSync(file, text, { encoding: 'utf8' });
}

function makeHomeScene() {
  // 0 Asset, 1 Scene, 2 Canvas, 3 CameraNode, 4 Camera,
  // 5 UITransform, 6 CanvasComp, 7 HomeScene, 8 Globals
  return [
    {
      __type__: 'cc.SceneAsset',
      _name: 'HomeScene',
      _objFlags: 0,
      __editorExtras__: {},
      _native: '',
      scene: { __id__: 1 },
    },
    {
      __type__: 'cc.Scene',
      _name: 'HomeScene',
      _objFlags: 0,
      __editorExtras__: {},
      _parent: null,
      _children: [{ __id__: 2 }],
      _active: true,
      _components: [],
      _prefab: null,
      _lpos: { __type__: 'cc.Vec3', x: 0, y: 0, z: 0 },
      _lrot: { __type__: 'cc.Quat', x: 0, y: 0, z: 0, w: 1 },
      _lscale: { __type__: 'cc.Vec3', x: 1, y: 1, z: 1 },
      _mobility: 0,
      _layer: 1073741824,
      _euler: { __type__: 'cc.Vec3', x: 0, y: 0, z: 0 },
      autoReleaseAssets: false,
      _globals: { __id__: 8 },
      _id: HOME_SCENE_UUID,
    },
    {
      __type__: 'cc.Node',
      _name: 'Canvas',
      _objFlags: 0,
      __editorExtras__: {},
      _parent: { __id__: 1 },
      _children: [{ __id__: 3 }],
      _active: true,
      _components: [{ __id__: 5 }, { __id__: 6 }, { __id__: 7 }],
      _prefab: null,
      _lpos: { __type__: 'cc.Vec3', x: 360, y: 640, z: 0 },
      _lrot: { __type__: 'cc.Quat', x: 0, y: 0, z: 0, w: 1 },
      _lscale: { __type__: 'cc.Vec3', x: 1, y: 1, z: 1 },
      _mobility: 0,
      _layer: 33554432,
      _euler: { __type__: 'cc.Vec3', x: 0, y: 0, z: 0 },
      _id: randomUUID(),
    },
    {
      __type__: 'cc.Node',
      _name: 'Camera',
      _objFlags: 0,
      __editorExtras__: {},
      _parent: { __id__: 2 },
      _children: [],
      _active: true,
      _components: [{ __id__: 4 }],
      _prefab: null,
      _lpos: { __type__: 'cc.Vec3', x: 0, y: 0, z: 1000 },
      _lrot: { __type__: 'cc.Quat', x: 0, y: 0, z: 0, w: 1 },
      _lscale: { __type__: 'cc.Vec3', x: 1, y: 1, z: 1 },
      _mobility: 0,
      _layer: 1073741824,
      _euler: { __type__: 'cc.Vec3', x: 0, y: 0, z: 0 },
      _id: randomUUID(),
    },
    {
      __type__: 'cc.Camera',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: 3 },
      _enabled: true,
      __prefab: null,
      _projection: 0,
      _priority: 0,
      _color: { __type__: 'cc.Color', r: 29, g: 36, b: 49, a: 255 },
      _depth: 1,
      _stencil: 0,
      _clearFlags: 7,
      _rect: { __type__: 'cc.Rect', x: 0, y: 0, width: 1, height: 1 },
      _orthoHeight: 640,
      _fov: 45,
      _near: 0,
      _far: 2000,
      _aperture: 19,
      _shutter: 7,
      _iso: 0,
      _screenScale: 1,
      _visibility: 1108344832,
      _targetTexture: null,
      _postProcess: null,
      _usePostProcess: false,
      _cameraType: -1,
      _trackingType: 0,
      _id: '',
    },
    {
      __type__: 'cc.UITransform',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: 2 },
      _enabled: true,
      __prefab: null,
      _contentSize: { __type__: 'cc.Size', width: 720, height: 1280 },
      _anchorPoint: { __type__: 'cc.Vec2', x: 0.5, y: 0.5 },
      _id: '',
    },
    {
      __type__: 'cc.Canvas',
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: 2 },
      _enabled: true,
      __prefab: null,
      _cameraComponent: { __id__: 4 },
      _alignCanvasWithScreen: true,
      _id: '',
    },
    {
      __type__: HOME_SCRIPT_COMPRESSED,
      _name: '',
      _objFlags: 0,
      __editorExtras__: {},
      node: { __id__: 2 },
      _enabled: true,
      __prefab: null,
      _id: '',
    },
    {
      __type__: 'cc.SceneGlobals',
      ambient: {
        __type__: 'cc.AmbientInfo',
        _skyColorHDR: { __type__: 'cc.Vec4', x: 0.2, y: 0.25, z: 0.3, w: 0.5 },
        _skyColor: { __type__: 'cc.Vec4', x: 0.2, y: 0.25, z: 0.3, w: 0.5 },
        _skyIllumHDR: 20000,
        _skyIllum: 20000,
        _groundAlbedoHDR: { __type__: 'cc.Vec4', x: 0.2, y: 0.2, z: 0.2, w: 1 },
        _groundAlbedo: { __type__: 'cc.Vec4', x: 0.2, y: 0.2, z: 0.2, w: 1 },
      },
      shadows: {
        __type__: 'cc.ShadowsInfo',
        _enabled: false,
        _type: 0,
        _normal: { __type__: 'cc.Vec3', x: 0, y: 1, z: 0 },
        _distance: 0,
        _shadowColor: { __type__: 'cc.Color', r: 0, g: 0, b: 0, a: 76 },
        _maxReceived: 4,
        _size: { __type__: 'cc.Vec2', x: 512, y: 512 },
      },
      fog: {
        __type__: 'cc.FogInfo',
        _type: 0,
        _fogColor: { __type__: 'cc.Color', r: 200, g: 200, b: 200, a: 255 },
        _enabled: false,
        _fogDensity: 0.3,
        _fogStart: 0.5,
        _fogEnd: 300,
        _fogAtten: 5,
        _fogTop: 1.5,
        _fogRange: 1.2,
        _accurate: false,
      },
      skybox: {
        __type__: 'cc.SkyboxInfo',
        _envLightingType: 0,
        _envmapHDR: null,
        _envmap: null,
        _envmapLodCount: 0,
        _diffuseMapHDR: null,
        _diffuseMap: null,
        _enabled: false,
        _useHDR: true,
        _editableMaterial: null,
        _reflectionHDR: null,
        _reflectionMap: null,
        _rotationAngle: 0,
      },
      octree: {
        __type__: 'cc.OctreeInfo',
        _enabled: false,
        _minPos: { __type__: 'cc.Vec3', x: -1024, y: -1024, z: -1024 },
        _maxPos: { __type__: 'cc.Vec3', x: 1024, y: 1024, z: 1024 },
        _depth: 8,
      },
      lightProbeInfo: {
        __type__: 'cc.LightProbeInfo',
        _giScale: 1,
        _giSamples: 1024,
        _bounces: 2,
        _reduceRinging: 0,
        _showProbe: true,
        _showWireframe: true,
        _showConvex: false,
        _data: null,
        _lightProbeSphereVolume: 1,
      },
      postSettings: {
        __type__: 'cc.PostSettingsInfo',
        _toneMappingType: 0,
      },
    },
  ];
}

const scenePath = path.join(scenesDir, 'HomeScene.scene');
writeNoBom(scenePath, JSON.stringify(makeHomeScene(), null, 2) + '\n');
writeNoBom(
  `${scenePath}.meta`,
  JSON.stringify(
    {
      ver: '1.1.50',
      importer: 'scene',
      imported: true,
      uuid: HOME_SCENE_UUID,
      files: ['.json'],
      subMetas: {},
      userData: {},
    },
    null,
    2,
  ) + '\n',
);
console.log('wrote HomeScene with compressed HomeScene script');
