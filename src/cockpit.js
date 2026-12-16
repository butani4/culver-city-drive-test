import * as T from 'three';
import { box, cyl, merge, prism, col } from './models.js';
import { canvasTex, FONT } from './world.js';
export class Cockpit {
  constructor(world, scene) {
    this.w = world; const g = this.g = new T.Group(); scene.add(g);
    this.ext = world.mkCar(0); scene.remove(this.ext); this.ext.idle = false; this.ext.body.material = new T.MeshPhysicalMaterial({ color: '#33506e', roughness: .3, metalness: .4, clearcoat: .8 }); g.add(this.ext); this.ext.position.set(0, 0, 0);
    const i = this.inn = new T.Group(); g.add(i); const vc = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: 1.5 });
    const D = '#4a4e54', D2 = '#33363b', L = '#767a80', B = '#a3998a'; const parts = [
      // dash
      prism([[.6, .72, .84], [1.25, .8, .84], [1.25, .8, -.84], [.6, .72, -.84]], [[.72, .865, .82], [1.22, .9, .82], [1.22, .9, -.82], [.72, .865, -.82]], D), box(.05, .13, 1.6, 1.22, .925, 0, '#1b1d20'), box(.1, .34, 1.66, .68, .58, 0, D2), box(.1, .025, 1.6, .655, .80, 0, '#8b7a5e'), box(.03, .15, .3, .64, .86, .03, '#0c0d0f'), box(.012, .13, .27, .622, .86, .03, '#17324a'), box(.5, .12, .24, .3, .5, 0, D2), cyl(.03, .035, .12, .38, .6, 0, '#111', 10),
      box(.06, .05, .22, .64, .76, .52, '#1a1b1e'), box(.06, .05, .22, .64, .76, -.72, '#1a1b1e'),
      // doors
      ...[1, -1].flatMap(s => [box(2.2, .5, .08, -.05, .68, s * .83, D), box(2.2, .05, .13, -.05, .94, s * .83, L), box(.5, .06, .09, .0, .72, s * .77, B)]),
      // pillars, header, roof
      ...[1, -1].flatMap(s => [prism([[1.02, .93, s * .84 + .035], [1.1, .93, s * .84 + .035], [1.1, .93, s * .84 - .035], [1.02, .93, s * .84 - .035]], [[.2, 1.44, s * .64 + .03], [.28, 1.44, s * .64 + .03], [.28, 1.44, s * .64 - .03], [.2, 1.44, s * .64 - .03]], L), box(.1, .56, .07, -.42, 1.18, s * .76, L), box(1.6, .06, .08, -.55, 1.43, s * .64, L), prism([[-1.45, .95, s * .8 + .04], [-1.2, .95, s * .8 + .04], [-1.2, .95, s * .8 - .04], [-1.45, .95, s * .8 - .04]], [[-1.12, 1.42, s * .62 + .04], [-.9, 1.42, s * .62 + .04], [-.9, 1.42, s * .62 - .04], [-1.12, 1.42, s * .62 - .04]], L)]),
      box(1.5, .04, 1.34, -.5, 1.465, 0, '#8d8a83'), box(.1, .05, 1.3, .25, 1.445, 0, L),
      // seats
      ...[[.42, -.35], [-.42, -.35]].flatMap(([z, x]) => [box(.16, .72, .48, x - .18, .83, z, B, 0, .16), box(.1, .18, .27, x - .32, 1.28, z, B, 0, .12), box(.52, .14, .5, x + .18, .45, z, B)]), box(.16, .5, 1.3, -1.18, .78, 0, B, 0, .2), box(.4, .04, 1.4, -1.45, .95, 0, D),
      // clipboard on the examiner's lap + examiner
      box(.28, .012, .21, .08, .72, .44, '#7a5230', 0, .35), box(.25, .014, .18, .08, .728, .44, '#f3f2ea', 0, .35),
    ]; const m = new T.Mesh(merge(parts), vc); i.add(m);
    const ex = merge([col(new T.CapsuleGeometry(.17, .34, 4, 12).translate(-.3, .88, .44), '#4a5a52'), col(new T.SphereGeometry(.105, 16, 12).translate(-.27, 1.28, .44), '#b98563'), col(new T.SphereGeometry(.115, 14, 10, 0, 7, 0, 1.7).translate(-.29, 1.3, .44), '#2b211b'), col(new T.CapsuleGeometry(.05, .3, 3, 8).rotateZ(1.1).translate(-.1, .82, .28), '#4a5a52'), col(new T.CapsuleGeometry(.05, .3, 3, 8).rotateZ(1.1).translate(-.1, .82, .61), '#4a5a52'), col(new T.CapsuleGeometry(.075, .4, 3, 8).rotateZ(1.57).translate(.05, .58, .36), '#33373d'), col(new T.CapsuleGeometry(.075, .4, 3, 8).rotateZ(1.57).translate(.05, .58, .53), '#33373d'), cyl(.045, .05, .1, -.28, 1.15, .44, '#b98563', 8)].map(q => q.index ? q.toNonIndexed() : q)); i.add(new T.Mesh(ex, vc));
    // steering wheel
    const sw = this.sw = new T.Group(); const r = new T.Mesh(new T.TorusGeometry(.18, .0145, 10, 40), new T.MeshStandardMaterial({ color: '#2b2e33', roughness: .55, envMapIntensity: 1.3 })); sw.add(r); const sp = new T.MeshStandardMaterial({ color: '#54585e', roughness: .5 }); const hub = new T.Mesh(new T.CylinderGeometry(.062, .07, .04, 20).rotateX(Math.PI / 2), sp); sw.add(hub); for (const a of [0, Math.PI, -Math.PI / 2]) { const s = new T.Mesh(new T.BoxGeometry(.13, .03, .014), sp); s.position.set(Math.cos(a) * .11, Math.sin(a) * .11, 0); s.rotation.z = a; sw.add(s); } const hold = new T.Group(); hold.position.set(.42, .73, -.37); hold.rotation.y = -Math.PI / 2; hold.rotation.order = 'YXZ'; hold.rotation.x = -.42; hold.add(sw); i.add(hold);
    // gauge cluster
    this.gc = document.createElement('canvas'); this.gc.width = 512; this.gc.height = 192; this.gt = new T.CanvasTexture(this.gc); this.gt.colorSpace = T.SRGBColorSpace; const gm = new T.Mesh(new T.PlaneGeometry(.31, .116), new T.MeshBasicMaterial({ map: this.gt, toneMapped: false })); gm.position.set(.615, .885, -.37); gm.rotation.order = 'YXZ'; gm.rotation.y = -Math.PI / 2; gm.rotation.x = -.2; i.add(gm); const hood = new T.Mesh(box(.17, .016, .38, .69, .95, -.37, D2), vc); i.add(hood); i.add(new T.Mesh(box(.1, .13, .37, .69, .885, -.37, D2), vc));
    // mirrors
    const RT = (w, h) => new T.WebGLRenderTarget(w, h, { samples: 2 }); this.mir = [];
    const mk = (w, h, pos, yaw, pitch, fov, cp, cy, housing) => { const rt = RT(Math.round(w * 2400), Math.round(h * 2400)); const ge = new T.PlaneGeometry(w, h), uv = ge.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, 1 - uv.getX(k)); const me = new T.Mesh(ge, new T.MeshBasicMaterial({ map: rt.texture })); me.position.set(...pos); me.rotation.order = 'YXZ'; me.rotation.y = yaw; me.rotation.x = pitch; const back = new T.Mesh(new T.BoxGeometry(w + .022, h + .022, .03), new T.MeshStandardMaterial({ color: housing || '#15171a', roughness: .5 })); back.position.z = -.018; me.add(back); i.add(me); const cam = new T.PerspectiveCamera(fov, w / h, .3, 420); cam.position.set(...cp); cam.rotation.order = 'YXZ'; cam.rotation.y = cy; g.add(cam); this.mir.push({ rt, cam, me }); };
    mk(.215, .056, [.44, 1.345, .0], -Math.PI / 2 - .3, .12, 13, [-1.6, 1.3, 0], Math.PI / 2, '#15171a');
    mk(.19, .125, [.78, 1.0, -1.0], -Math.PI / 2 + .42, .06, 21, [.6, 1.05, -1.02], Math.PI / 2 + .1, '#33506e');
    mk(.19, .125, [.78, 1.0, 1.0], -Math.PI / 2 - .66, .06, 21, [.6, 1.05, 1.02], Math.PI / 2 - .1, '#33506e');
    i.add(new T.Mesh(cyl(.008, .008, .08, .46, 1.41, .0, '#222', 6), vc));
    this.mi = 0; this.hood = new T.Group();
  }
  gauges(c, mph, lim, t) {
    const k = [Math.round(mph), c.gear, c.sig && (t * 1.5 % 1) < .55 ? c.sig : 0, c.lights].join(); if (k === this.gk) return; this.gk = k; const g = this.gc.getContext('2d'); g.fillStyle = '#07090b'; g.fillRect(0, 0, 512, 192);
    g.strokeStyle = '#2d343b'; g.lineWidth = 10; g.beginPath(); g.arc(256, 122, 98, Math.PI * .86, Math.PI * 2.14); g.stroke(); g.strokeStyle = '#e8eef2'; g.beginPath(); g.arc(256, 122, 98, Math.PI * .86, Math.PI * (.86 + 1.28 * Math.min(1, mph / 90))); g.stroke();
    g.fillStyle = '#f5f8fa'; g.textAlign = 'center'; g.font = `700 84px ${FONT}`; g.fillText(Math.round(mph), 256, 138); g.font = `600 22px ${FONT}`; g.fillStyle = '#8e9aa5'; g.fillText('MPH', 256, 166); g.font = `700 46px ${FONT}`; g.fillStyle = c.gear === 'R' ? '#ffb02e' : '#e8eef2'; g.fillText(c.gear, 428, 150);
    const blink = (t * 1.5 % 1) < .55; for (const s of [-1, 1]) { g.fillStyle = c.sig === s && blink ? '#2fe07f' : '#1b2228'; const x = 256 + s * 178; g.beginPath(); g.moveTo(x + s * 34, 56); g.lineTo(x, 26); g.lineTo(x, 44); g.lineTo(x - s * 30, 44); g.lineTo(x - s * 30, 68); g.lineTo(x, 68); g.lineTo(x, 86); g.fill(); } this.gt.needsUpdate = true;
  }
  update(c, t, cam, view, renderer, scene) {
    const g = this.g; g.position.set(c.x, c.y, c.z); g.rotation.order = 'YZX'; g.rotation.y = -c.h; this.pit = (this.pit || 0) + ((c.a || 0) * .0045 - (this.pit || 0)) * .12; g.rotation.z = this.pit; this.rol = (this.rol || 0) + ((c.v * c.v * Math.tan(c.steer) / 2.75) * -.005 - (this.rol || 0)) * .1; g.rotation.x = -this.rol;
    const inside = view === 'in'; this.ext.visible = true; this.ext.children[0].visible = this.ext.children[1].visible = !inside || Math.abs(c.look) > 3; this.inn.visible = inside; this.ext.bl.visible = !inside; this.ext.bl.material = this.w.red[c.brake > .03 ? 1 : 0]; const bl = (t * 1.5 % 1) < .55; this.ext.sg[0].visible = !inside && c.sig < 0 && bl; this.ext.sg[1].visible = !inside && c.sig > 0 && bl; this.sw.rotation.z = -c.steer * 9;
    if (!this.hoodM) { const s = prism([[1.05, .86, .84], [2.28, .68, .74], [2.28, .68, -.74], [1.05, .86, -.84]], [[1.05, .97, .78], [2.2, .785, .66], [2.2, .785, -.66], [1.05, .97, -.78]]); this.hoodM = new T.Mesh(s, this.ext.body.material); this.hoodM.receiveShadow = true; g.add(this.hoodM); } this.hoodM.visible = inside;
    if (inside) { const back = this.back = (this.back || 0) + ((c.back ? 1 : 0) - (this.back || 0)) * .18; cam.position.set(-.06 + back * .1, 1.19, -.37 + back * .2).applyMatrix4(g.matrixWorld); g.updateMatrixWorld(); cam.position.set(-.16 + Math.abs(c.look) * .03 + back * .12, 1.2, -.37 + Math.sin(c.look) * .05 + back * .22); g.localToWorld(cam.position); cam.rotation.order = 'YXZ'; cam.rotation.set(-.05 + this.pit * .6, -Math.PI / 2 - c.h - c.look * .8 - back * 2.75, 0); }
    else { const k = 1 - Math.pow(.0009, 1 / 60), tx = c.x - Math.cos(c.h) * 8.2, tz = c.z - Math.sin(c.h) * 8.2; if (!this.cc || Math.hypot(this.cc.x - tx, this.cc.z - tz) > 25) this.cc = new T.Vector3(tx, c.y + 3.4, tz); this.cc.x += (tx - this.cc.x) * k; this.cc.z += (tz - this.cc.z) * k; this.cc.y += (c.y + 3.4 - this.cc.y) * k; cam.position.copy(this.cc); const a = c.look * .5; cam.lookAt(c.x + Math.cos(c.h + a) * 7, c.y + 1.1, c.z + Math.sin(c.h + a) * 7); }
  }
  mirrors(renderer, scene, all) { if (!this.inn.visible) return; const vis = this.inn.visible; this.inn.visible = false; this.hoodM.visible = false; const K = this.ext.children; K[0].visible = K[1].visible = true; const n = all ? 3 : 1; for (let q = 0; q < n; q++) { const m = this.mir[this.mi++ % 3]; renderer.setRenderTarget(m.rt); renderer.render(scene, m.cam); } renderer.setRenderTarget(null); K[0].visible = K[1].visible = false; this.inn.visible = vis; this.hoodM.visible = true; }
}
