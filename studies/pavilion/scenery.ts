import { H, W, type Mode } from './model';

type XY = readonly [number, number];
const grain = document.createElement('canvas'); grain.width = grain.height = 256;
const g = grain.getContext('2d')!;
let seed = 7421;
function random() { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; }
for (let i = 0; i < 4500; i++) {
  const x = random() * 256, y = random() * 256;
  g.strokeStyle = random() > .45 ? 'rgba(255,255,242,.15)' : 'rgba(55,52,42,.055)';
  g.lineWidth = .4 + random() * .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + random() * 4 - 2, y + random() * 3); g.stroke();
}
function polygon(ctx: CanvasRenderingContext2D, points: readonly XY[]) {
  ctx.beginPath(); points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath();
}
function card(ctx: CanvasRenderingContext2D, points: readonly XY[], colour: string, depth = 0) {
  ctx.save(); polygon(ctx, points); ctx.fillStyle = colour;
  if (depth) { ctx.shadowColor = 'rgba(40,40,31,.15)'; ctx.shadowBlur = depth * 2; ctx.shadowOffsetX = depth; ctx.shadowOffsetY = depth * 1.5; }
  ctx.fill(); ctx.shadowColor = 'transparent'; ctx.clip(); ctx.fillStyle = ctx.createPattern(grain, 'repeat')!;
  ctx.fillRect(0, 0, W, H); ctx.restore();
}
function rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, colour: string, shadow = 0) {
  card(ctx, [[x,y],[x+w,y],[x+w,y+h],[x,y+h]], colour, shadow);
}
function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, colour: string) {
  ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill();
}

/** A quiet, open pavilion assembled from separate paper faces. The rear frame,
 * floor, front frame and roof can be staged independently; no raster temple or
 * architectural app runtime is imported. Dimensions are illustration units. */
export function backdrop(ctx: CanvasRenderingContext2D, mode: Mode) {
  ctx.fillStyle = '#e9e6db'; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = ctx.createPattern(grain,'repeat')!; ctx.fillRect(0,0,W,H);
  // A broad empty backdrop preserves the paper outfit's small print.
  card(ctx, [[38,663],[124,619],[221,633],[343,607],[490,627],[631,602],[793,630],[888,658],[931,757],[903,844],[96,850],[41,789]], '#b8beaa');
  card(ctx, [[63,711],[214,666],[404,653],[655,650],[846,697],[900,786],[833,833],[285,846],[82,817]], '#d3d2bf', mode === 'stage' ? 2 : 0);
  // Moss is edge material, leaving a clear stone path and no competing flowers.
  card(ctx, [[59,745],[85,714],[133,721],[167,752],[136,780],[77,777]], '#9ba78d');
  card(ctx, [[792,802],[816,773],[868,764],[905,790],[882,820],[838,833]], '#8f9d82');
  const stones: XY[][] = [
    [[436,704],[567,700],[600,720],[464,730]],
    [[461,739],[616,728],[644,755],[480,770]],
    [[490,782],[659,766],[694,804],[516,826]],
  ];
  stones.forEach((p, i) => card(ctx,p, ['#c3c4b9','#babdb3','#c7c9bf'][i], mode === 'stage' ? 1.4 : 0));
  // One low foreground stone, not a fence across her shoes.
  card(ctx, [[204,809],[216,785],[249,771],[290,783],[310,811],[282,823],[227,823]], '#979f94', mode === 'stage' ? 3 : 0);
  card(ctx, [[216,786],[249,774],[290,785],[271,792],[234,796]], '#b7bdb0');
  bareBranch(ctx, mode);
}
function bareBranch(ctx: CanvasRenderingContext2D, mode: Mode) {
  if (mode === 'stage') ellipse(ctx,145,790,40,9,'rgba(50,60,45,.09)');
  const paths: [XY[], number, number][] = [
    [[[141,789],[149,687],[145,585],[160,476],[154,368]],9,3],
    [[[149,681],[113,639],[92,571]],5,1.8],
    [[[146,595],[188,545],[203,492]],5,1.8],
    [[[155,502],[128,459],[117,420]],4,1.5],
    [[[159,463],[188,439],[204,410]],3,1.5],
    [[[114,640],[83,652]],2.7,1.2],
  ];
  for (const [points, start, end] of paths) {
    const left: XY[] = [], right: XY[] = [];
    points.forEach(([x,y],i) => {
      const a = points[Math.max(0,i-1)], b = points[Math.min(points.length-1,i+1)];
      const d = Math.hypot(b[0]-a[0],b[1]-a[1]); const w = (start+(end-start)*i/(points.length-1))/2;
      left.push([x-(b[1]-a[1])/d*w,y+(b[0]-a[0])/d*w]); right.push([x+(b[1]-a[1])/d*w,y-(b[0]-a[0])/d*w]);
    });
    card(ctx,[...left,...right.reverse()],'#71634d',mode === 'stage' ? .6 : 0);
  }
}
export function pavilionBack(ctx: CanvasRenderingContext2D, mode: Mode) {
  const depth = mode === 'stage';
  // The low plinth has a real visible front edge, with a step onto the path.
  card(ctx, [[255,693],[765,693],[800,739],[226,739]], '#c0bba7', depth ? 3 : 0);
  card(ctx, [[226,739],[800,739],[797,753],[229,753]], '#9d9a88');
  card(ctx, [[440,753],[603,753],[622,769],[425,769]], '#c4c3b4', depth ? 2 : 0);
  card(ctx, [[425,769],[622,769],[622,776],[425,776]], '#a5a797');
  // Rear columns and lintel are paler; the open centre contains no wall.
  rect(ctx,319,223,18,474,'#a69b80', depth ? 2 : 0);
  rect(ctx,686,223,18,474,'#a69b80', depth ? 2 : 0);
  rect(ctx,319,243,385,15,'#a99f88');
  card(ctx,[[337,258],[369,258],[337,292]],'#afa48a');
  card(ctx,[[686,258],[654,258],[686,292]],'#afa48a');
  // A low side rail shows the short distance from rear to front.
  card(ctx,[[337,623],[273,654],[273,665],[337,637]],'#a89b7d');
  card(ctx,[[686,623],[747,654],[747,665],[686,637]],'#a89b7d');
}
export function pavilionFront(ctx: CanvasRenderingContext2D, mode: Mode) {
  const shadow = mode === 'stage' ? 3 : 0;
  rect(ctx,252,223,25,510,'#8b7b5c',shadow); rect(ctx,745,223,25,510,'#8b7b5c',shadow);
  rect(ctx,252,223,5,510,'#b1a17c'); rect(ctx,745,223,5,510,'#b1a17c');
  rect(ctx,246,718,36,20,'#9e9e8e'); rect(ctx,740,718,36,20,'#9e9e8e');
  rect(ctx,252,226,518,18,'#8b7b5c',shadow);
  card(ctx,[[277,244],[319,244],[277,286]],'#a49370');
  card(ctx,[[745,244],[703,244],[745,286]],'#a49370');
  // A folded, gently lifted eave; broad paper planes instead of tiny tiles.
  card(ctx,[[181,210],[230,204],[330,176],[423,125],[600,125],[694,176],[792,204],[843,210],[811,230],[212,230]],'#616f68',shadow);
  card(ctx,[[181,210],[230,204],[330,176],[423,125],[511,119],[511,211],[212,220]],'#78857b');
  card(ctx,[[511,119],[600,125],[694,176],[792,204],[843,210],[811,220],[511,211]],'#6b7970');
  card(ctx,[[212,220],[511,211],[811,220],[811,230],[212,230]],'#4e6058');
  rect(ctx,416,120,191,7,'#596b62',1);
  // Only a handful of scores; restraint leaves the blossom print crispest.
  ctx.save(); ctx.strokeStyle='rgba(225,229,211,.20)'; ctx.lineWidth=1;
  [[447,128,335,214],[478,126,420,213],[546,126,600,214],[577,128,688,215]].forEach(([x,y,u,v])=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
  });ctx.restore();
}
let frontMask: Uint8ClampedArray | undefined;
export function frontAt(x: number, y: number) {
  // Pick against the same drawn cut edges, including braces and lifted eaves.
  // The soft shadows do not steal a touch from a garment beside a post.
  if (!frontMask) {
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const mask = canvas.getContext('2d')!; pavilionFront(mask, 'flat');
    frontMask = mask.getImageData(0,0,W,H).data;
  }
  const px = Math.floor(x), py = Math.floor(y);
  return px >= 0 && px < W && py >= 0 && py < H && frontMask[(py*W+px)*4+3] > 240;
}
export function contact(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save(); ctx.filter='blur(5px)'; ellipse(ctx,x+5,y+3,76*scale,10*scale,'rgba(48,55,42,.15)');ctx.restore();
}
