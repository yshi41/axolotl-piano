var It=(e=>typeof require<"u"?require:typeof Proxy<"u"?new Proxy(e,{get:(t,n)=>(typeof require<"u"?require:t)[n]}):e)(function(e){if(typeof require<"u")return require.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')});var Mr=["webgpu","wasm-threads","wasm"],B0=["models","tab","segment","detect","dewarp","staff","ocr","xml"],N0=["bad_input","busy","cancelled","engine_failed","engine_missing","not_music","tablature_only","timeout","worker_lost"],nn=(e,t,n,r=0)=>({backend:e,durationMs:r,engine:"browser",error:t,log:n,musicXml:"",ok:!1,staves:[],tablature:[],texts:[]});var Rr=e=>e.reason instanceof Error&&e.reason.name==="TimeoutError";var Br=e=>typeof e=="object"&&e!==null,Nr=e=>typeof e=="number"&&Number.isInteger(e),D0=e=>Mr.some(t=>t===e),Dr=(e,t)=>{let n=globalThis[t];return typeof n=="function"&&e instanceof n},Ao=e=>Dr(e,"Blob")||Dr(e,"ImageBitmap")||Dr(e,"ImageData"),rn=e=>({ok:!1,why:e}),Vt=e=>({ok:!0,value:e});function Ur(e){if(!Br(e))return rn(`a message that is ${e===null?"null":typeof e}`);let{id:t,kind:n}=e;switch(n){case"ready":return D0(e.backend)&&typeof e.numThreads=="number"&&typeof e.reason=="string"?Vt({backend:e.backend,kind:n,numThreads:e.numThreads,reason:e.reason}):rn("a ready with no backend");case"init-failed":return Vt({kind:n,message:String(e.message)});case"progress":return Nr(t)&&Br(e.progress)?Vt({id:t,kind:n,progress:e.progress}):rn("a progress with no id");case"result":return Nr(t)&&Br(e.result)&&typeof e.result.ok=="boolean"?Vt({id:t,kind:n,result:e.result}):rn("a result with no id or no ok");case"error":return Vt({id:Nr(t)?t:null,kind:n,message:String(e.message)});case"closed":return Vt({kind:n});default:return rn(`the event ${JSON.stringify(n)??typeof n}`)}}var Co=.5,U0=2e3,zo=3e4,P0=()=>globalThis.document?.baseURI??globalThis.location?.href,Oo=e=>new URL(e,P0()).href,Pr=class{backend;backendReason;numThreads;#s;#t;#o;#n;#e;#l=1;#d=Promise.resolve();#r;constructor(t,n){this.backend=n.backend,this.backendReason=n.reason,this.numThreads=n.numThreads,this.#r=t,t.addEventListener("message",r=>this.#f(r.data)),t.addEventListener("error",r=>this.#a(`the worker failed: ${r.message||"no message"}`)),t.addEventListener("messageerror",()=>this.#a("the worker sent a message that could not be read"))}recognizePage(t,n={}){return this.#c(t,n,{kind:"page",minTextScore:n.minTextScore??Co,ocr:n.ocr??!0,textLayer:n.textLayer??[]})}readTextStrips(t,n,r={}){return this.#c(t,r,{kind:"texts",minTextScore:r.minTextScore??Co,staves:n.map(({cx:i,cy:a,h:s,index:u,w:l})=>({cx:i,cy:a,h:s,index:u,w:l}))})}#c(t,n,r){let{onProgress:i,signal:a}=n,s=(l,c)=>Promise.resolve(nn(this.backend,l,c));if(this.#o!==void 0)return s("cancelled","the recognizer was disposed");if(this.#t!==void 0)return s("worker_lost",this.#t);if(!Ao(t))return s("bad_input","the page is not a Blob, ImageBitmap or ImageData");if(a?.aborted)return s(Rr(a)?"timeout":"cancelled","aborted before it started");if(this.#e!==void 0)return s("busy",`page ${this.#e.id} is still being read`);let u=this.#l;return this.#l+=1,new Promise(l=>{let c=()=>{let f=a!==void 0&&Rr(a);this.#u({id:u,kind:"cancel",timeout:f}),this.#i(u,nn(this.backend,f?"timeout":"cancelled","aborted by the caller"))};this.#e={id:u,onProgress:i,settle:f=>{a?.removeEventListener("abort",c),l(f)}},a?.addEventListener("abort",c,{once:!0}),this.#d.then(()=>this.#p(u,t,r)).catch(()=>{})})}dispose(){return this.#o??=this.#h(),this.#o}#p(t,n,r){if(this.#e?.id!==t||this.#t!==void 0)return;let i=()=>{};this.#d=new Promise(a=>{i=a}),this.#n={done:i,id:t},this.#u({id:t,kind:"recognize",page:n,task:r})}#i(t,n){let r=this.#e;r?.id===t&&(this.#e=void 0,r.settle(n))}#f(t){let n=Ur(t);if(!n.ok){this.#a(`the worker sent ${n.why}`);return}let r=n.value;r.kind==="progress"?this.#e?.id===r.id&&this.#e.onProgress?.(r.progress):r.kind==="result"?(this.#n?.id===r.id&&(this.#n.done(),this.#n=void 0),this.#i(r.id,r.result)):r.kind==="error"?this.#a(`protocol error from the worker: ${r.message}`):r.kind==="closed"&&this.#s?.()}#u(t){this.#r.postMessage(t)}#a(t){if(this.#t!==void 0)return;this.#t=t;let n=this.#e;n!==void 0&&this.#i(n.id,nn(this.backend,"worker_lost",t)),this.#n?.done(),this.#s?.(),this.#r.terminate()}async#h(){let t=this.#e;if(t!==void 0&&this.#i(t.id,nn(this.backend,"cancelled","the recognizer was disposed")),this.#t===void 0){let n,r=new Promise(i=>{this.#s=i,n=setTimeout(i,U0)});this.#u({kind:"close"}),await r,clearTimeout(n)}this.#t??="the recognizer was disposed",this.#r.terminate()}};function L0(e){return new Promise((t,n)=>{let r=setTimeout(()=>{s(),n(new Error(`homr-web's worker did not answer init within ${zo/1e3} s`))},zo),i=u=>{let l=Ur(u.data);s(),l.ok&&l.value.kind==="ready"?t(l.value):l.ok&&l.value.kind==="init-failed"?n(new Error(`homr-web could not start: ${l.value.message}`)):n(new Error(`homr-web's worker answered init with ${l.ok?l.value.kind:l.why}`))},a=u=>{s(),n(new Error(`homr-web's worker did not load: ${u.message||"no message"}`))},s=()=>{clearTimeout(r),e.removeEventListener("message",i),e.removeEventListener("error",a)};e.addEventListener("message",i),e.addEventListener("error",a)})}async function q0(e){let t={kind:"init",settings:{baseUrl:Oo(e.baseUrl),prefer:e.prefer??"webgpu",wasmPaths:e.wasmPaths===void 0?null:Oo(e.wasmPaths)}},n=e.createWorker?.()??new Worker(new URL("./worker.js",import.meta.url),{type:"module"});try{let r=L0(n);return n.postMessage(t),new Pr(n,await r)}catch(r){throw n.terminate(),r}}var W0=(e,t)=>t.x0+e*(t.x1-t.x0);function G0(e,t){let n=t.x1-t.x0,r=t.y1-t.y0;return{cx:t.x0+e.cx*n,cy:t.y0+e.cy*r,h:e.h*r,index:e.index,w:e.w*n}}var Ro={A:9,B:11,C:0,D:2,E:4,F:5,G:7},Bo={4:["G3","D4","A4","E5"],5:["G4","D3","G3","B3","D4"],6:["E2","A2","D3","G3","B3","E4"]},No={4:[{letters:"GDAE",names:["standard","standard tuning","normal"]},{letters:"AEAE",names:["cross","cross tuning","cross a"]}],5:[{letters:"gDGBD",names:["standard","standard tuning","open g","g tuning","sol ouvert","open sol"]},{letters:"gCGCD",names:["double c","double do"]},{letters:"gDGCD",names:["sawmill","mountain minor","g modal","modal"]},{letters:"aDADE",names:["double d","double re"]},{letters:"f#DF#AD",names:["open d","re ouvert","open re"]},{letters:"gCGBD",names:["c tuning","drop c"]},{letters:"aEAC#E",names:["open a","la ouvert","open la"]}],6:[{letters:"EADGBE",names:["standard","standard tuning","normal","e standard"]},{letters:"DADGBE",names:["drop d","drop re"]},{letters:"DADGBD",names:["double drop d"]},{letters:"DADGAD",names:["dadgad"]},{letters:"DADF#AD",names:["open d","re ouvert","open re"]},{letters:"DGDGBD",names:["open g","sol ouvert","open sol"]},{letters:"EBEG#BE",names:["open e","mi ouvert","open mi"]},{letters:"EAEAC#E",names:["open a","la ouvert","open la"]},{letters:"CGCGCE",names:["open c","do ouvert","open do"]},{letters:"CGCFAD",names:["drop c","drop do"]}]},F0=[4,5,6],V0=e=>F0.includes(e),n1=[...new Set(Object.values(No).flatMap(e=>e.flatMap(t=>t.names)))].sort((e,t)=>t.length-e.length);var H0=/([A-Ga-g])(#|b)?/g;var j0={"#":1,b:-1},K0={"-1":"b",0:"",1:"#"},Do=(e,t)=>({alter:j0[t??""]??0,step:e.toUpperCase()});var X0=/^([A-G])([#b]?)(-?\d)$/;function rt(e){let t=e.trim().match(X0);if(!t)throw new RangeError(`not a pitch name: ${JSON.stringify(e)}`);let n=Do(t[1],t[2]);return 12*(Number(t[3])+1)+Ro[n.step]+n.alter}function Y0(e,t){let n=rt(t),r=Ro[e.step]+e.alter,i=((r-n)%12+12)%12,a=i<6?n+i:n+i-12;return`${e.step}${K0[e.alter]}${(a-r)/12-1}`}function Z0(e){if(!V0(e.length))return;let t=Bo[e.length];return e.map((n,r)=>Y0(n,t[r])).reverse()}var Q0=e=>[...e.matchAll(H0)].map(([,t,n])=>Do(t,n));var Uo=e=>[...Bo[e]].reverse(),J0=["banjo5","tenorBanjo","mandolin","guitar"];var Mo=[["E4","A3","D3","G2"],["A4","D4","G3","C3"]];function Lr(e){let t=n=>No[n].flatMap(r=>{let i=Z0(Q0(r.letters));return i===void 0?[]:[i]});switch(e){case"banjo5":return t(5);case"guitar":return t(6);case"mandolin":return t(4);case"tenorBanjo":return[...Mo];case 4:return[...t(4),...Mo];default:return t(e)}}function Po(e){let{capo:t,tuning:n}=e;return n?.status==="read"?{capo:t?.fret??0,strings:n.strings.map(rt)}:void 0}var ey=e=>({capo:0,strings:Uo(e).map(rt)});function ty(e,t=Po(e)){if(t===void 0)throw new RangeError(`no tuning read for this ${e.lines}-line tab${e.tuning===void 0?"":` (${e.tuning.status}: ${JSON.stringify(e.tuning.text)})`}; pass one, e.g. standardTuning(${e.lines})`);if(t.strings.length!==e.lines)throw new RangeError(`${t.strings.length} tuned strings for a ${e.lines}-line tab`);if(!Number.isInteger(t.capo)||t.capo<0||t.capo>24)throw new RangeError(`capo ${t.capo} is not a fret from 0 to 24`);let n=r=>({...r,midi:t.strings[r.string-1]+t.capo+r.fret});return e.events.map(r=>({notes:r.notes.map(n),x:r.x}))}var Lo={alikeSpacing:.1,besideLineShare:.25,cropPad:.25,cutOutside:.5,cutPieceWidth:.2,faintLineCover:.8,gapTolerance:.2,handInSpaceShare:1/3,hangingCentred:.2,hangingHead:.5,hangingHeadWidth:2,hangingHeight:1.5,hangingReach:1.3,hangingThinShare:.8,jogWidths:2,knockOutReach:.15,lineCoverShare:.5,markBand:.75,maxBreak:5,maxFret:24,maxGapShare:.03,maxHidden:2,maxMarkHeight:1.15,maxMarkWidth:1,maxSlope:.006,maxThickness:4,mergeGap:.18,mergeWidth:1.2,minAlikeTabs:2,minDigitShare:.5,minDigits:4,minGap:5,minHanging:2,minKnockOutShare:.5,minMarkHeight:.35,minMarkWidth:.08,minMedianHeight:.75,minOverlap:.6,minRowCover:.1,minRun:12,minRunShare:1/45,onLine:.3,penLineGray:64,penShare:.5,readBatch:6,sameSizeTolerance:.2,sampleSize:12,solidShare:.8,stemLength:2,strokeReach:.3,strokeWidth:.4,stubLength:.3,thicknessShare:1/400};var g1={maxHeight:Lo.maxMarkHeight,maxWidth:Lo.maxMarkWidth};var ra=Object.defineProperty,ry=Object.getOwnPropertyDescriptor,iy=Object.getOwnPropertyNames,ay=Object.prototype.hasOwnProperty,sy=(e=>typeof It<"u"?It:typeof Proxy<"u"?new Proxy(e,{get:(t,n)=>(typeof It<"u"?It:t)[n]}):e)(function(e){if(typeof It<"u")return It.apply(this,arguments);throw Error('Dynamic require of "'+e+'" is not supported')}),U=(e,t,n)=>()=>{if(n)throw n[0];try{return e&&(t=e(e=0)),t}catch(r){throw n=[r],r}},Zt=(e,t)=>{for(var n in t)ra(e,n,{get:t[n],enumerable:!0})},oy=(e,t,n,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of iy(t))!ay.call(e,i)&&i!==n&&ra(e,i,{get:()=>t[i],enumerable:!(r=ry(t,i))||r.enumerable});return e},wn=e=>oy(ra({},"__esModule",{value:!0}),e),an,ht,jt,qo,Ic,Ec=U(()=>{"use strict";an=new Map,ht=[],jt=(e,t,n)=>{if(t&&typeof t.init=="function"&&typeof t.createInferenceSessionHandler=="function"){let r=an.get(e);if(r===void 0)an.set(e,{backend:t,priority:n});else{if(r.priority>n)return;if(r.priority===n&&r.backend!==t)throw new Error(`cannot register backend "${e}" using priority ${n}`)}if(n>=0){let i=ht.indexOf(e);i!==-1&&ht.splice(i,1);for(let a=0;a<ht.length;a++)if(an.get(ht[a]).priority<=n){ht.splice(a,0,e);return}ht.push(e)}return}throw new TypeError("not a valid backend")},qo=async e=>{let t=an.get(e);if(!t)return"backend not found.";if(t.initialized)return t.backend;if(t.aborted)return t.error;{let n=!!t.initPromise;try{return n||(t.initPromise=t.backend.init(e)),await t.initPromise,t.initialized=!0,t.backend}catch(r){return n||(t.error=`${r}`,t.aborted=!0),t.error}finally{delete t.initPromise}}},Ic=async e=>{let t=e.executionProviders||[],n=t.map(l=>typeof l=="string"?l:l.name),r=n.length===0?ht:n,i,a=[],s=new Set;for(let l of r){let c=await qo(l);typeof c=="string"?a.push({name:l,err:c}):(i||(i=c),i===c&&s.add(l))}if(!i)throw new Error(`no available backend found. ERR: ${a.map(l=>`[${l.name}] ${l.err}`).join(", ")}`);for(let{name:l,err:c}of a)n.includes(l)&&console.warn(`removing requested execution provider "${l}" from session options because it is not available: ${c}`);let u=t.filter(l=>s.has(typeof l=="string"?l:l.name));return[i,new Proxy(e,{get:(l,c)=>c==="executionProviders"?u:Reflect.get(l,c)})]}}),uy=U(()=>{"use strict";Ec()}),Ac,ly=U(()=>{"use strict";Ac="1.30.0"}),qr,Ce,Cc=U(()=>{"use strict";ly(),qr="warning",Ce={wasm:{},webgl:{},webgpu:{},versions:{common:Ac},set logLevel(e){if(e!==void 0){if(typeof e!="string"||["verbose","info","warning","error","fatal"].indexOf(e)===-1)throw new Error(`Unsupported logging level: ${e}`);qr=e}},get logLevel(){return qr}},Object.defineProperty(Ce,"logLevel",{enumerable:!0})}),we,dy=U(()=>{"use strict";Cc(),we=Ce}),zc,Oc,cy=U(()=>{"use strict";zc=(e,t)=>{let n=typeof document<"u"?document.createElement("canvas"):new OffscreenCanvas(1,1);n.width=e.dims[3],n.height=e.dims[2];let r=n.getContext("2d");if(r!=null){let i,a;t?.tensorLayout!==void 0&&t.tensorLayout==="NHWC"?(i=e.dims[2],a=e.dims[3]):(i=e.dims[3],a=e.dims[2]);let s=t?.format!==void 0?t.format:"RGB",u=t?.norm,l,c;u===void 0||u.mean===void 0?l=[255,255,255,255]:typeof u.mean=="number"?l=[u.mean,u.mean,u.mean,u.mean]:(l=[u.mean[0],u.mean[1],u.mean[2],0],u.mean[3]!==void 0&&(l[3]=u.mean[3])),u===void 0||u.bias===void 0?c=[0,0,0,0]:typeof u.bias=="number"?c=[u.bias,u.bias,u.bias,u.bias]:(c=[u.bias[0],u.bias[1],u.bias[2],0],u.bias[3]!==void 0&&(c[3]=u.bias[3]));let f=a*i,p=0,g=f,_=f*2,y=-1;s==="RGBA"?(p=0,g=f,_=f*2,y=f*3):s==="RGB"?(p=0,g=f,_=f*2):s==="RBG"&&(p=0,_=f,g=f*2);for(let w=0;w<a;w++)for(let k=0;k<i;k++){let x=(e.data[p++]-c[0])*l[0],b=(e.data[g++]-c[1])*l[1],T=(e.data[_++]-c[2])*l[2],S=y===-1?255:(e.data[y++]-c[3])*l[3];r.fillStyle="rgba("+x+","+b+","+T+","+S+")",r.fillRect(k,w,1,1)}if("toDataURL"in n)return n.toDataURL();throw new Error("toDataURL is not supported")}else throw new Error("Can not access image data")},Oc=(e,t)=>{let n=typeof document<"u"?document.createElement("canvas").getContext("2d"):new OffscreenCanvas(1,1).getContext("2d"),r;if(n!=null){let i,a,s;t?.tensorLayout!==void 0&&t.tensorLayout==="NHWC"?(i=e.dims[2],a=e.dims[1],s=e.dims[3]):(i=e.dims[3],a=e.dims[2],s=e.dims[1]);let u=t!==void 0&&t.format!==void 0?t.format:"RGB",l=t?.norm,c,f;l===void 0||l.mean===void 0?c=[255,255,255,255]:typeof l.mean=="number"?c=[l.mean,l.mean,l.mean,l.mean]:(c=[l.mean[0],l.mean[1],l.mean[2],255],l.mean[3]!==void 0&&(c[3]=l.mean[3])),l===void 0||l.bias===void 0?f=[0,0,0,0]:typeof l.bias=="number"?f=[l.bias,l.bias,l.bias,l.bias]:(f=[l.bias[0],l.bias[1],l.bias[2],0],l.bias[3]!==void 0&&(f[3]=l.bias[3]));let p=a*i;if(t!==void 0&&(t.format!==void 0&&s===4&&t.format!=="RGBA"||s===3&&t.format!=="RGB"&&t.format!=="BGR"))throw new Error("Tensor format doesn't match input tensor dims");let g=4,_=0,y=1,w=2,k=3,x=0,b=p,T=p*2,S=-1;u==="RGBA"?(x=0,b=p,T=p*2,S=p*3):u==="RGB"?(x=0,b=p,T=p*2):u==="RBG"&&(x=0,T=p,b=p*2),r=n.createImageData(i,a);for(let E=0;E<a*i;_+=g,y+=g,w+=g,k+=g,E++)r.data[_]=(e.data[x++]-f[0])*c[0],r.data[y]=(e.data[b++]-f[1])*c[1],r.data[w]=(e.data[T++]-f[2])*c[2],r.data[k]=S===-1?255:(e.data[S++]-f[3])*c[3]}else throw new Error("Can not access image data");return r}}),Dn,Mc,Rc,Bc,Nc,Dc,py=U(()=>{"use strict";ia(),Dn=(e,t)=>{if(e===void 0)throw new Error("Image buffer must be defined");if(t.height===void 0||t.width===void 0)throw new Error("Image height and width must be defined");if(t.tensorLayout==="NHWC")throw new Error("NHWC Tensor layout is not supported yet");let{height:n,width:r}=t,i=t.norm??{mean:255,bias:0},a,s;typeof i.mean=="number"?a=[i.mean,i.mean,i.mean,i.mean]:a=[i.mean[0],i.mean[1],i.mean[2],i.mean[3]??255],typeof i.bias=="number"?s=[i.bias,i.bias,i.bias,i.bias]:s=[i.bias[0],i.bias[1],i.bias[2],i.bias[3]??0];let u=t.format!==void 0?t.format:"RGBA",l=t.tensorFormat!==void 0&&t.tensorFormat!==void 0?t.tensorFormat:"RGB",c=n*r,f=l==="RGBA"?new Float32Array(c*4):new Float32Array(c*3),p=4,g=0,_=1,y=2,w=3,k=0,x=c,b=c*2,T=-1;u==="RGB"&&(p=3,g=0,_=1,y=2,w=-1),l==="RGBA"?T=c*3:l==="RBG"?(k=0,b=c,x=c*2):l==="BGR"&&(b=0,x=c,k=c*2);for(let S=0;S<c;S++,g+=p,y+=p,_+=p,w+=p)f[k++]=(e[g]+s[0])/a[0],f[x++]=(e[_]+s[1])/a[1],f[b++]=(e[y]+s[2])/a[2],T!==-1&&w!==-1&&(f[T++]=(e[w]+s[3])/a[3]);return l==="RGBA"?new Ne("float32",f,[1,4,n,r]):new Ne("float32",f,[1,3,n,r])},Mc=async(e,t)=>{let n=typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement,r=typeof ImageData<"u"&&e instanceof ImageData,i=typeof ImageBitmap<"u"&&e instanceof ImageBitmap,a=typeof e=="string",s,u=t??{},l=()=>{if(typeof document<"u")return document.createElement("canvas");if(typeof OffscreenCanvas<"u")return new OffscreenCanvas(1,1);throw new Error("Canvas is not supported")},c=f=>typeof HTMLCanvasElement<"u"&&f instanceof HTMLCanvasElement||f instanceof OffscreenCanvas?f.getContext("2d"):null;if(n){let f=l();f.width=e.width,f.height=e.height;let p=c(f);if(p!=null){let g=e.height,_=e.width;if(t!==void 0&&t.resizedHeight!==void 0&&t.resizedWidth!==void 0&&(g=t.resizedHeight,_=t.resizedWidth),t!==void 0){if(u=t,t.tensorFormat!==void 0)throw new Error("Image input config format must be RGBA for HTMLImageElement");u.tensorFormat="RGBA",u.height=g,u.width=_}else u.tensorFormat="RGBA",u.height=g,u.width=_;p.drawImage(e,0,0),s=p.getImageData(0,0,_,g).data}else throw new Error("Can not access image data")}else if(r){let f,p;if(t!==void 0&&t.resizedWidth!==void 0&&t.resizedHeight!==void 0?(f=t.resizedHeight,p=t.resizedWidth):(f=e.height,p=e.width),t!==void 0&&(u=t),u.format="RGBA",u.height=f,u.width=p,t!==void 0){let g=l();g.width=p,g.height=f;let _=c(g);if(_!=null)_.putImageData(e,0,0),s=_.getImageData(0,0,p,f).data;else throw new Error("Can not access image data")}else s=e.data}else if(i){if(t===void 0)throw new Error("Please provide image config with format for Imagebitmap");let f=l();f.width=e.width,f.height=e.height;let p=c(f);if(p!=null){let g=e.height,_=e.width;return p.drawImage(e,0,0,_,g),s=p.getImageData(0,0,_,g).data,u.height=g,u.width=_,Dn(s,u)}else throw new Error("Can not access image data")}else{if(a)return new Promise((f,p)=>{let g=l(),_=c(g);if(!e||!_)return p();let y=new Image;y.crossOrigin="Anonymous",y.src=e,y.onload=()=>{g.width=y.width,g.height=y.height,_.drawImage(y,0,0,g.width,g.height);let w=_.getImageData(0,0,g.width,g.height);u.height=g.height,u.width=g.width,f(Dn(w.data,u))}});throw new Error("Input data provided is not supported - aborted tensor creation")}if(s!==void 0)return Dn(s,u);throw new Error("Input data provided is not supported - aborted tensor creation")},Rc=(e,t)=>{let{width:n,height:r,download:i,dispose:a}=t,s=[1,r,n,4];return new Ne({location:"texture",type:"float32",texture:e,dims:s,download:i,dispose:a})},Bc=(e,t)=>{let{dataType:n,dims:r,download:i,dispose:a}=t;return new Ne({location:"gpu-buffer",type:n??"float32",gpuBuffer:e,dims:r,download:i,dispose:a})},Nc=(e,t)=>{let{dataType:n,dims:r,download:i,dispose:a}=t;return new Ne({location:"ml-tensor",type:n??"float32",mlTensor:e,dims:r,download:i,dispose:a})},Dc=(e,t,n)=>new Ne({location:"cpu-pinned",type:e,data:t,dims:n??[t.length]})}),Mt,gn,Wr,Uc,fy=U(()=>{"use strict";Mt=new Map([["float32",Float32Array],["uint8",Uint8Array],["int8",Int8Array],["uint16",Uint16Array],["int16",Int16Array],["int32",Int32Array],["bool",Uint8Array],["float64",Float64Array],["uint32",Uint32Array],["int4",Uint8Array],["uint4",Uint8Array]]),gn=new Map([[Float32Array,"float32"],[Uint8Array,"uint8"],[Int8Array,"int8"],[Uint16Array,"uint16"],[Int16Array,"int16"],[Int32Array,"int32"],[Float64Array,"float64"],[Uint32Array,"uint32"]]),Wr=!1,Uc=()=>{if(!Wr){Wr=!0;let e=typeof BigInt64Array<"u"&&BigInt64Array.from,t=typeof BigUint64Array<"u"&&BigUint64Array.from,n=globalThis.Float16Array,r=typeof n<"u"&&n.from;e&&(Mt.set("int64",BigInt64Array),gn.set(BigInt64Array,"int64")),t&&(Mt.set("uint64",BigUint64Array),gn.set(BigUint64Array,"uint64")),r?(Mt.set("float16",n),gn.set(n,"float16")):Mt.set("float16",Uint16Array)}}}),Pc,Lc,hy=U(()=>{"use strict";ia(),Pc=e=>{let t=1;for(let n=0;n<e.length;n++){let r=e[n];if(typeof r!="number"||!Number.isSafeInteger(r))throw new TypeError(`dims[${n}] must be an integer, got: ${r}`);if(r<0)throw new RangeError(`dims[${n}] must be a non-negative integer, got: ${r}`);t*=r}return t},Lc=(e,t)=>{switch(e.location){case"cpu":return new Ne(e.type,e.data,t);case"cpu-pinned":return new Ne({location:"cpu-pinned",data:e.data,type:e.type,dims:t});case"texture":return new Ne({location:"texture",texture:e.texture,type:e.type,dims:t});case"gpu-buffer":return new Ne({location:"gpu-buffer",gpuBuffer:e.gpuBuffer,type:e.type,dims:t});case"ml-tensor":return new Ne({location:"ml-tensor",mlTensor:e.mlTensor,type:e.type,dims:t});default:throw new Error(`tensorReshape: tensor location ${e.location} is not supported`)}}}),Ne,ia=U(()=>{"use strict";cy(),py(),fy(),hy(),Ne=class{constructor(e,t,n){Uc();let r,i;if(typeof e=="object"&&"location"in e)switch(this.dataLocation=e.location,r=e.type,i=e.dims,e.location){case"cpu-pinned":{let s=Mt.get(r);if(!s)throw new TypeError(`unsupported type "${r}" to create tensor from pinned buffer`);if(!(e.data instanceof s))throw new TypeError(`buffer should be of type ${s.name}`);this.cpuData=e.data;break}case"texture":{if(r!=="float32")throw new TypeError(`unsupported type "${r}" to create tensor from texture`);this.gpuTextureData=e.texture,this.downloader=e.download,this.disposer=e.dispose;break}case"gpu-buffer":{if(r!=="float32"&&r!=="float16"&&r!=="int32"&&r!=="int64"&&r!=="uint32"&&r!=="uint8"&&r!=="bool"&&r!=="uint4"&&r!=="int4")throw new TypeError(`unsupported type "${r}" to create tensor from gpu buffer`);this.gpuBufferData=e.gpuBuffer,this.downloader=e.download,this.disposer=e.dispose;break}case"ml-tensor":{if(r!=="float32"&&r!=="float16"&&r!=="int32"&&r!=="int64"&&r!=="uint32"&&r!=="uint64"&&r!=="int8"&&r!=="uint8"&&r!=="bool"&&r!=="uint4"&&r!=="int4")throw new TypeError(`unsupported type "${r}" to create tensor from MLTensor`);this.mlTensorData=e.mlTensor,this.downloader=e.download,this.disposer=e.dispose;break}default:throw new Error(`Tensor constructor: unsupported location '${this.dataLocation}'`)}else{let s,u;if(typeof e=="string")if(r=e,u=n,e==="string"){if(!Array.isArray(t))throw new TypeError("A string tensor's data must be a string array.");s=t}else{let l=Mt.get(e);if(l===void 0)throw new TypeError(`Unsupported tensor type: ${e}.`);if(Array.isArray(t)){if(e==="float16"&&l===Uint16Array||e==="uint4"||e==="int4")throw new TypeError(`Creating a ${e} tensor from number array is not supported. Please use ${l.name} as data.`);e==="uint64"||e==="int64"?s=l.from(t,BigInt):s=l.from(t)}else if(t instanceof l)s=t;else if(t instanceof Uint8ClampedArray)if(e==="uint8")s=Uint8Array.from(t);else throw new TypeError("A Uint8ClampedArray tensor's data must be type of uint8");else if(e==="float16"&&t instanceof Uint16Array&&l!==Uint16Array)s=new globalThis.Float16Array(t.buffer,t.byteOffset,t.length);else throw new TypeError(`A ${r} tensor's data must be type of ${l}`)}else if(u=t,Array.isArray(e)){if(e.length===0)throw new TypeError("Tensor type cannot be inferred from an empty array.");let l=typeof e[0];if(l==="string")r="string",s=e;else if(l==="boolean")r="bool",s=Uint8Array.from(e);else throw new TypeError(`Invalid element type of data array: ${l}.`)}else if(e instanceof Uint8ClampedArray)r="uint8",s=Uint8Array.from(e);else{let l=gn.get(e.constructor);if(l===void 0)throw new TypeError(`Unsupported type for tensor data: ${e.constructor}.`);r=l,s=e}if(u===void 0)u=[s.length];else if(!Array.isArray(u))throw new TypeError("A tensor's dims must be a number array");i=u,this.cpuData=s,this.dataLocation="cpu"}let a=Pc(i);if(this.cpuData&&a!==this.cpuData.length&&!((r==="uint4"||r==="int4")&&Math.ceil(a/2)===this.cpuData.length))throw new Error(`Tensor's size(${a}) does not match data length(${this.cpuData.length}).`);this.type=r,this.dims=i,this.size=a}static async fromImage(e,t){return Mc(e,t)}static fromTexture(e,t){return Rc(e,t)}static fromGpuBuffer(e,t){return Bc(e,t)}static fromMLTensor(e,t){return Nc(e,t)}static fromPinnedBuffer(e,t,n){return Dc(e,t,n)}toDataURL(e){return zc(this,e)}toImageData(e){return Oc(this,e)}get data(){if(this.ensureValid(),!this.cpuData)throw new Error("The data is not on CPU. Use `getData()` to download GPU data to CPU, or use `texture` or `gpuBuffer` property to access the GPU data directly.");return this.cpuData}get location(){return this.dataLocation}get texture(){if(this.ensureValid(),!this.gpuTextureData)throw new Error("The data is not stored as a WebGL texture.");return this.gpuTextureData}get gpuBuffer(){if(this.ensureValid(),!this.gpuBufferData)throw new Error("The data is not stored as a WebGPU buffer.");return this.gpuBufferData}get mlTensor(){if(this.ensureValid(),!this.mlTensorData)throw new Error("The data is not stored as a WebNN MLTensor.");return this.mlTensorData}async getData(e){switch(this.ensureValid(),this.dataLocation){case"cpu":case"cpu-pinned":return this.data;case"texture":case"gpu-buffer":case"ml-tensor":{if(!this.downloader)throw new Error("The current tensor is not created with a specified data downloader.");if(this.isDownloading)throw new Error("The current tensor is being downloaded.");try{this.isDownloading=!0;let t=await this.downloader();return this.downloader=void 0,this.dataLocation="cpu",this.cpuData=t,e&&this.disposer&&(this.disposer(),this.disposer=void 0),t}finally{this.isDownloading=!1}}default:throw new Error(`cannot get data from location: ${this.dataLocation}`)}}dispose(){if(this.isDownloading)throw new Error("The current tensor is being downloaded.");this.disposer&&(this.disposer(),this.disposer=void 0),this.cpuData=void 0,this.gpuTextureData=void 0,this.gpuBufferData=void 0,this.mlTensorData=void 0,this.downloader=void 0,this.isDownloading=void 0,this.dataLocation="none"}ensureValid(){if(this.dataLocation==="none")throw new Error("The tensor is disposed.")}reshape(e){if(this.ensureValid(),this.downloader||this.disposer)throw new Error("Cannot reshape a tensor that owns GPU resource.");return Lc(this,e)}}}),Le,qc=U(()=>{"use strict";ia(),Le=Ne}),Jn,Gr,et,Xe,Nt,Dt,Wc=U(()=>{"use strict";Cc(),Jn=(e,t)=>{(typeof Ce.trace>"u"?!Ce.wasm.trace:!Ce.trace)||console.timeStamp(`${e}::ORT::${t}`)},Gr=(e,t)=>{let n=new Error().stack?.split(/\r\n|\r|\n/g)||[],r=!1;for(let i=0;i<n.length;i++){if(r&&!n[i].includes("TRACE_FUNC")){let a=`FUNC_${e}::${n[i].trim().split(" ")[1]}`;t&&(a+=`::${t}`),Jn("CPU",a);return}n[i].includes("TRACE_FUNC")&&(r=!0)}},et=e=>{(typeof Ce.trace>"u"?!Ce.wasm.trace:!Ce.trace)||Gr("BEGIN",e)},Xe=e=>{(typeof Ce.trace>"u"?!Ce.wasm.trace:!Ce.trace)||Gr("END",e)},Nt=e=>{(typeof Ce.trace>"u"?!Ce.wasm.trace:!Ce.trace)||console.time(`ORT::${e}`)},Dt=e=>{(typeof Ce.trace>"u"?!Ce.wasm.trace:!Ce.trace)||console.timeEnd(`ORT::${e}`)}}),Gc,my=U(()=>{"use strict";Ec(),qc(),Wc(),Gc=class Fc{constructor(t){this.handler=t}async run(t,n,r){et(),Nt("InferenceSession.run");let i={},a={};if(typeof t!="object"||t===null||t instanceof Le||Array.isArray(t))throw new TypeError("'feeds' must be an object that use input names as keys and OnnxValue as corresponding values.");let s=!0;if(typeof n=="object"){if(n===null)throw new TypeError("Unexpected argument[1]: cannot be null.");if(n instanceof Le)throw new TypeError("'fetches' cannot be a Tensor");if(Array.isArray(n)){if(n.length===0)throw new TypeError("'fetches' cannot be an empty array.");s=!1;for(let c of n){if(typeof c!="string")throw new TypeError("'fetches' must be a string array or an object.");if(this.outputNames.indexOf(c)===-1)throw new RangeError(`'fetches' contains invalid output name: ${c}.`);i[c]=null}if(typeof r=="object"&&r!==null)a=r;else if(typeof r<"u")throw new TypeError("'options' must be an object.")}else{let c=!1,f=Object.getOwnPropertyNames(n);for(let p of this.outputNames)if(f.indexOf(p)!==-1){let g=n[p];(g===null||g instanceof Le)&&(c=!0,s=!1,i[p]=g)}if(c){if(typeof r=="object"&&r!==null)a=r;else if(typeof r<"u")throw new TypeError("'options' must be an object.")}else a=n}}else if(typeof n<"u")throw new TypeError("Unexpected argument[1]: must be 'fetches' or 'options'.");for(let c of this.inputNames)if(typeof t[c]>"u")throw new Error(`input '${c}' is missing in 'feeds'.`);if(s)for(let c of this.outputNames)i[c]=null;let u=await this.handler.run(t,i,a),l={};for(let c in u)if(Object.hasOwnProperty.call(u,c)){let f=u[c];f instanceof Le?l[c]=f:l[c]=new Le(f.type,f.data,f.dims)}return Dt("InferenceSession.run"),Xe(),l}async release(){return this.handler.dispose()}static async create(t,n,r,i){et(),Nt("InferenceSession.create");let a,s={};if(typeof t=="string"){if(a=t,typeof n=="object"&&n!==null)s=n;else if(typeof n<"u")throw new TypeError("'options' must be an object.")}else if(t instanceof Uint8Array){if(a=t,typeof n=="object"&&n!==null)s=n;else if(typeof n<"u")throw new TypeError("'options' must be an object.")}else if(t instanceof ArrayBuffer||typeof SharedArrayBuffer<"u"&&t instanceof SharedArrayBuffer){let f=t,p=0,g=t.byteLength;if(typeof n=="object"&&n!==null)s=n;else if(typeof n=="number"){if(p=n,!Number.isSafeInteger(p))throw new RangeError("'byteOffset' must be an integer.");if(p<0||p>=f.byteLength)throw new RangeError(`'byteOffset' is out of range [0, ${f.byteLength}).`);if(g=t.byteLength-p,typeof r=="number"){if(g=r,!Number.isSafeInteger(g))throw new RangeError("'byteLength' must be an integer.");if(g<=0||p+g>f.byteLength)throw new RangeError(`'byteLength' is out of range (0, ${f.byteLength-p}].`);if(typeof i=="object"&&i!==null)s=i;else if(typeof i<"u")throw new TypeError("'options' must be an object.")}else if(typeof r<"u")throw new TypeError("'byteLength' must be a number.")}else if(typeof n<"u")throw new TypeError("'options' must be an object.");a=new Uint8Array(f,p,g)}else throw new TypeError("Unexpected argument[0]: must be 'path' or 'buffer'.");let[u,l]=await Ic(s),c=await u.createInferenceSessionHandler(a,l);return Dt("InferenceSession.create"),Xe(),new Fc(c)}startProfiling(){this.handler.startProfiling()}endProfiling(){this.handler.endProfiling()}get inputNames(){return this.handler.inputNames}get outputNames(){return this.handler.outputNames}get inputMetadata(){return this.handler.inputMetadata}get outputMetadata(){return this.handler.outputMetadata}}}),aa,gy=U(()=>{"use strict";my(),aa=Gc}),yy=U(()=>{"use strict"}),_y=U(()=>{"use strict"}),by=U(()=>{"use strict"}),wy=U(()=>{"use strict"}),$y={};Zt($y,{InferenceSession:()=>aa,TRACE:()=>Jn,TRACE_EVENT_BEGIN:()=>Nt,TRACE_EVENT_END:()=>Dt,TRACE_FUNC_BEGIN:()=>et,TRACE_FUNC_END:()=>Xe,Tensor:()=>Le,env:()=>we,registerBackend:()=>jt});var qe=U(()=>{"use strict";uy(),dy(),gy(),qc(),yy(),_y(),Wc(),by(),wy()}),sa=U(()=>{"use strict"}),Vc={};Zt(Vc,{default:()=>Hc});var Fr,Vr,Hc,xy=U(()=>{"use strict";tm(),qt(),oa(),Fr="ort-wasm-proxy-worker",Vr=globalThis.self?.name===Fr,Vr&&(self.onmessage=e=>{let{type:t,in:n}=e.data;try{switch(t){case"init-wasm":ua(n.wasm).then(()=>{Sa(n).then(()=>{postMessage({type:t})},r=>{postMessage({type:t,err:r})})},r=>{postMessage({type:t,err:r})});break;case"init-ep":{let{epName:r,env:i}=n;Ta(i,r).then(()=>{postMessage({type:t})},a=>{postMessage({type:t,err:a})});break}case"copy-from":{let{buffer:r}=n,i=sr(r);postMessage({type:t,out:i});break}case"create":{let{model:r,options:i}=n;Ia(r,i).then(a=>{postMessage({type:t,out:a})},a=>{postMessage({type:t,err:a})});break}case"release":Ea(n),postMessage({type:t});break;case"run":{let{sessionId:r,inputIndices:i,inputs:a,outputIndices:s,options:u}=n;Aa(r,i,a,s,new Array(s.length).fill(null),u).then(l=>{l.some(c=>c[3]!=="cpu")?postMessage({type:t,err:"Proxy does not support non-cpu tensor location."}):postMessage({type:t,out:l},za([...a,...l]))},l=>{postMessage({type:t,err:l})});break}case"end-profiling":Ca(n),postMessage({type:t});break;default:}}catch(r){postMessage({type:t,err:r})}}),Hc=Vr?null:e=>new Worker(e??Be,{type:"module",name:Fr})}),jc={};Zt(jc,{default:()=>Kc});async function Wo(e={}){var t=e,n=!!globalThis.window,r=!!globalThis.WorkerGlobalScope,i=r&&self.name?.startsWith("em-pthread");t.mountExternalData=(o,d)=>{o.startsWith("./")&&(o=o.substring(2)),(t.ad||(t.ad=new Map)).set(o,d)},t.unmountExternalData=()=>{delete t.ad,delete t.Yd,delete t.Xd,delete t.be},globalThis.SharedArrayBuffer??new WebAssembly.Memory({initial:0,maximum:0,shared:!0}).buffer.constructor;let a=o=>async(...d)=>{try{if(t.$c)throw Error("Session already started");let m=t.$c={Nd:d[0],errors:[]},h=await o(...d);if(t.$c!==m)throw Error("Session mismatch");t.hd?.flush();let $=m.errors;if(0<$.length){let I=await Promise.all($);if(I=I.filter(C=>C),0<I.length)throw Error(I.join(`
`))}return h}finally{t.$c=null}};t.jsepInit=(o,d)=>{if(o==="webgpu"){[t.hd,t.Dd,t.Hd,t.jd,t.Gd,t.bc,t.Id,t.Kd,t.Ed,t.Fd,t.Jd]=d;let m=t.hd;t.jsepRegisterBuffer=(h,$,I,C)=>m.registerBuffer(h,$,I,C),t.jsepGetBuffer=h=>m.getBuffer(h),t.jsepCreateDownloader=(h,$,I)=>m.createDownloader(h,$,I),t.jsepOnCreateSession=h=>{m.onCreateSession(h)},t.jsepOnReleaseSession=h=>{m.onReleaseSession(h)},t.jsepOnRunStart=h=>m.onRunStart(h),t.Ld=(h,$)=>{m.upload(h,$)}}else if(o==="webnn"){let m=d[0];[t.Vd,t.vd,t.webnnEnsureTensor,t.wd,t.webnnDownloadTensor,t.Ud,t.webnnEnableTraceEvent]=d.slice(1),t.webnnReleaseTensorId=t.vd,t.webnnUploadTensor=t.wd,t.webnnRegisterMLContext=t.Ud,t.webnnOnRunStart=h=>m.onRunStart(h),t.webnnOnRunEnd=m.onRunEnd.bind(m),t.webnnOnReleaseSession=h=>{m.onReleaseSession(h)},t.webnnCreateMLTensorDownloader=(h,$)=>m.createMLTensorDownloader(h,$),t.webnnRegisterMLTensor=(h,$,I,C)=>m.registerMLTensor(h,$,I,C),t.webnnCreateMLContext=h=>m.createMLContext(h),t.webnnRegisterGraphInput=m.registerGraphInput.bind(m),t.webnnIsGraphInput=m.isGraphInput.bind(m),t.webnnRegisterGraphOutput=m.registerGraphOutput.bind(m),t.webnnIsGraphOutput=m.isGraphOutput.bind(m),t.webnnCreateTemporaryTensor=m.createTemporaryTensor.bind(m),t.webnnIsGraphInputOutputTypeSupported=m.isGraphInputOutputTypeSupported.bind(m)}};let s=()=>{let o=d=>(...m)=>{let h=Ze;return m=d(...m),Ze!=h?new Promise(($,I)=>{wr={resolve:$,reject:I}}):m};(()=>{for(let d of["_OrtAppendExecutionProvider","_OrtCreateSession","_OrtRun","_OrtRunWithBinding","_OrtBindInput"])t[d]=o(t[d])})(),a!==void 0&&(t._OrtRun=a(t._OrtRun),t._OrtRunWithBinding=a(t._OrtRunWithBinding)),s=void 0};t.asyncInit=()=>{s?.()};var u,l,c=(o,d)=>{throw d},f=import.meta.url,p="";if(n||r){try{p=new URL(".",f).href}catch{}r&&(l=o=>{var d=new XMLHttpRequest;return d.open("GET",o,!1),d.responseType="arraybuffer",d.send(null),new Uint8Array(d.response)}),u=async o=>{if(z(o))return new Promise((m,h)=>{var $=new XMLHttpRequest;$.open("GET",o,!0),$.responseType="arraybuffer",$.onload=()=>{$.status==200||$.status==0&&$.response?m($.response):h($.status)},$.onerror=h,$.send(null)});var d=await fetch(o,{credentials:"same-origin"});if(d.ok)return d.arrayBuffer();throw Error(d.status+" : "+d.url)}}var g,_,y,w,k,x,b=console.log.bind(console),T=console.error.bind(console),S=b,E=T,A=!1,z=o=>o.startsWith("file://");function v(){dt.buffer!=Y.buffer&&K()}if(i){let o=function(d){try{var m=d.data,h=m.Vc;if(h==="load"){let $=[];self.onmessage=I=>$.push(I),x=()=>{postMessage({Vc:"loaded"});for(let I of $)o(I);self.onmessage=o};for(let I of m.Ad)t[I]&&!t[I].proxy||(t[I]=(...C)=>{postMessage({Vc:"callHandler",yd:I,args:C})},I=="print"&&(S=t[I]),I=="printErr"&&(E=t[I]));dt=m.Rd,K(),_=m.Sd,xe(),Nn()}else if(h==="run"){(function($){var I=(v(),P)[$+52>>>2>>>0];$=(v(),P)[$+56>>>2>>>0],Ds(I,I-$),se(I)})(m.Uc),Sr(m.Uc,0,0,1,0,0),Da(),yr(m.Uc),q||(zs(),q=!0);try{km(m.Pd,m.ed)}catch($){if($!="unwind")throw $}}else m.target!=="setimmediate"&&(h==="checkMailbox"?q&&An():h&&(E(`worker: received unknown command ${h}`),E(m)))}catch($){throw Os(),$}};var D=o,q=!1;self.onunhandledrejection=d=>{throw d.reason||d},self.onmessage=o}var Y,W,H,oe,O,P,ee,te,Z,ie,N,Q=!1;function K(){var o=dt.buffer;t.HEAP8=Y=new Int8Array(o),H=new Int16Array(o),t.HEAPU8=W=new Uint8Array(o),oe=new Uint16Array(o),t.HEAP32=O=new Int32Array(o),t.HEAPU32=P=new Uint32Array(o),ee=new Float32Array(o),te=new Float64Array(o),Z=new BigInt64Array(o),ie=new BigUint64Array(o)}function V(){Q=!0,i?x():nt.ub()}function $e(o){throw E(o="Aborted("+o+")"),A=!0,o=new WebAssembly.RuntimeError(o+". Build with -sASSERTIONS for more info."),k?.(o),o}function Oe(){return{a:{ma:Xg,hb:Kg,g:Sm,J:Tm,f:Im,o:Em,i:Am,$:Cm,b:zm,S:Om,Ha:Ga,n:Mm,aa:ja,Ya:Ka,Da:Xa,Fa:Ya,Za,Wa:Qa,Pa:Ja,Va:es,ka:ts,Ea:ns,Ba:rs,Xa:is,Ca:as,cb:Rm,fa:Nm,wa:Dm,ua:Pm,ea:qm,N:Wm,H:Gm,va:Fm,_:Zm,xa:Qm,Sa:Jm,za:tg,Ia:ng,sa:rg,ga:ig,Ra:yr,$a:ag,Q:lg,r:hg,c:mr,ib:mg,y:gg,M:yg,D:_g,l:bg,s:fs,jb:wg,I:$g,R:xg,j:vg,u:kg,q:Sg,k:Tg,Ma:Ig,Na:Eg,Oa:Ag,Ka:ys,La:_s,ta:bs,eb:zg,bb:Rg,v:Bg,ba:Ng,ha:Dg,ab:Og,V:Ug,_a:Pg,Aa:Lg,F:Cg,U:qg,la:Rn,ya:Gg,gb:Wg,fb:Fg,Ta:vs,Ua:ks,Ga:dr,T:Ss,Ja:Ts,ja:Is,Qa:Es,ia:As,lb:O0,na:I0,mb:z0,oa:T0,G:m0,e:Jg,t:Zg,w:Yg,B:l0,nb:v0,Z:x0,x:n0,pa:k0,X:E0,ca:$0,ob:w0,pb:b0,O:d0,qb:y0,qa:_0,rb:g0,L:f0,Y:S0,d:Qg,A:t0,m:e0,kb:M0,p:i0,z:a0,C:r0,E:s0,K:c0,ra:h0,P:A0,da:p0,W:C0,sb:u0,tb:o0,h:Hg,a:dt,db:lr}}}async function xe(){function o(h,$){var I=nt=h.exports;h={};for(let[C,B]of Object.entries(I))typeof B=="function"?(I=sg(B),h[C]=I):h[C]=B;return nt=h,nt=(function(){var C=nt,B=G=>ae=>G(ae)>>>0,L=G=>()=>G()>>>0;return(C=Object.assign({},C)).vb=B(C.vb),C.Zb=L(C.Zb),C.$b=B(C.$b),C.nc=B(C.nc),C.oc=L(C.oc),C.sc=B(C.sc),C})(),Ba.push(nt.ac),Cs=(h=nt).vb,zs=h.wb,t._OrtInit=h.xb,t._OrtGetLastError=h.yb,t._OrtCreateSessionOptions=h.zb,t._OrtAppendExecutionProvider=h.Ab,t._OrtAddFreeDimensionOverride=h.Bb,t._OrtAddSessionConfigEntry=h.Cb,t._OrtReleaseSessionOptions=h.Db,t._OrtCreateSession=h.Eb,t._OrtReleaseSession=h.Fb,t._OrtGetInputOutputCount=h.Gb,t._OrtGetInputOutputMetadata=h.Hb,t._OrtFree=h.Ib,t._OrtCreateTensor=h.Jb,t._OrtGetTensorData=h.Kb,t._OrtReleaseTensor=h.Lb,t._OrtCreateRunOptions=h.Mb,t._OrtAddRunConfigEntry=h.Nb,t._OrtReleaseRunOptions=h.Ob,t._OrtCreateBinding=h.Pb,t._OrtBindInput=h.Qb,t._OrtBindOutput=h.Rb,t._OrtClearBoundOutputs=h.Sb,t._OrtReleaseBinding=h.Tb,t._OrtRunWithBinding=h.Ub,t._OrtRun=h.Vb,t._OrtEndProfiling=h.Wb,t._JsepOutput=h.Xb,t._JsepGetNodeName=h.Yb,Bn=h.Zb,Qe=t._free=h._b,en=t._malloc=h.$b,Sr=h.cc,Os=h.dc,Ms=h.ec,Rs=h.fc,Tr=h.gc,Bs=h.hc,Ns=h.ic,le=h.jc,tn=h.kc,Ds=h.lc,se=h.mc,Ir=h.nc,ue=h.oc,Us=h.pc,Er=h.qc,Ps=h.rc,Ls=h.sc,qs=h.tc,Ar=h.uc,Ws=h.vc,Gs=h.wc,Fs=h.xc,Vs=h.yc,Hs=h.zc,js=h.Ac,Ks=h.Bc,Xs=h.Cc,Ys=h.Dc,Zs=h.Ec,Qs=h.Fc,Js=h.Gc,eo=h.Hc,to=h.Ic,no=h.Jc,ro=h.Kc,io=h.Lc,ao=h.Mc,so=h.Nc,oo=h.Oc,uo=h.Pc,lo=h.Qc,co=h.Sc,po=h.Tc,fo=h.cd,ho=h.dd,mo=h.id,go=h.nd,yo=h.od,_o=h.pd,bo=h.qd,wo=h.rd,$o=h.sd,xo=h.td,vo=h.ud,ko=h.zd,So=h.Zd,To=h._d,Io=h.$d,Eo=h.ae,_=$,nt}var d,m=Oe();return t.instantiateWasm?new Promise(h=>{t.instantiateWasm(m,($,I)=>{h(o($,I))})}):i?o(new WebAssembly.Instance(_,Oe()),_):(N??=t.locateFile?t.locateFile?t.locateFile("ort-wasm-simd-threaded.jsep.wasm",p):p+"ort-wasm-simd-threaded.jsep.wasm":new URL("ort-wasm-simd-threaded.jsep.wasm",import.meta.url).href,d=await(async function(h){var $=N;if(!g&&!z($))try{var I=fetch($,{credentials:"same-origin"});return await WebAssembly.instantiateStreaming(I,h)}catch(C){E(`wasm streaming compile failed: ${C}`),E("falling back to ArrayBuffer instantiation")}return(async function(C,B){try{var L=await(async function(G){if(!g)try{var ae=await u(G);return new Uint8Array(ae)}catch{}if(G==N&&g)G=new Uint8Array(g);else{if(!l)throw"both async and sync fetching of the wasm failed";G=l(G)}return G})(C);return await WebAssembly.instantiate(L,B)}catch(G){E(`failed to asynchronously prepare wasm: ${G}`),$e(G)}})($,h)})(m),o(d.instance,d.module))}class Ae{name="ExitStatus";constructor(d){this.message=`Program terminated with exit(${d})`,this.status=d}}var me=o=>{o.terminate(),o.onmessage=()=>{}},ve=[],Re=0,vt=null,kn=o=>{lt.length==0&&(Pa(),Ua(lt[0]));var d=lt.pop();if(!d)return 6;Qt.push(d),kt[o.Uc]=d,d.Uc=o.Uc;var m={Vc:"run",Pd:o.Od,ed:o.ed,Uc:o.Uc};return d.postMessage(m,o.md),0},ut=0,be=(o,d,...m)=>{var h,$=16*m.length,I=ue(),C=Ir($),B=C>>>3;for(h of m)typeof h=="bigint"?((v(),Z)[B++>>>0]=1n,(v(),Z)[B++>>>0]=h):((v(),Z)[B++>>>0]=0n,(v(),te)[B++>>>0]=h);return o=Ms(o,0,$,C,d),se(I),o};function lr(o){if(i)return be(0,1,o);if(y=o,!(0<ut)){for(var d of Qt)me(d);for(d of lt)me(d);lt=[],Qt=[],kt={},A=!0}c(0,new Ae(o))}function Ra(o){if(i)return be(1,0,o);dr(o)}var dr=o=>{if(y=o,i)throw Ra(o),"unwind";lr(o)},lt=[],Qt=[],Ba=[],kt={},Na=o=>{var d=o.Uc;delete kt[d],lt.push(o),Qt.splice(Qt.indexOf(o),1),o.Uc=0,Rs(d)};function Da(){Ba.forEach(o=>o())}var Ua=o=>new Promise(d=>{o.onmessage=$=>{var I=$.data;if($=I.Vc,I.bd&&I.bd!=Bn()){var C=kt[I.bd];C?C.postMessage(I,I.md):E(`Internal error! Worker sent a message "${$}" to target pthread ${I.bd}, but that thread no longer exists!`)}else $==="checkMailbox"?An():$==="spawnThread"?kn(I):$==="cleanupThread"?En(()=>{Na(kt[I.Qd])}):$==="loaded"?(o.loaded=!0,d(o)):I.target==="setimmediate"?o.postMessage(I):$==="uncaughtException"?o.onerror(I.error):$==="callHandler"?t[I.yd](...I.args):$&&E(`worker sent an unknown command ${$}`)},o.onerror=$=>{throw E(`worker sent an error! ${$.filename}:${$.lineno}: ${$.message}`),$};var m,h=[];for(m of[])t.propertyIsEnumerable(m)&&h.push(m);o.postMessage({Vc:"load",Ad:h,Rd:dt,Sd:_})});function Pa(){var o=new Worker((()=>{let d=URL;return import.meta.url>"file:"&&import.meta.url<"file;"?new d("ort.bundle.min.mjs",import.meta.url):new URL(import.meta.url)})(),{type:"module",workerData:"em-pthread",name:"em-pthread"});lt.push(o)}var dt,km=(o,d)=>{ut=0,o=Ar(o,d),0<ut?y=o:Tr(o)},Sn=[],Tn=0;function Sm(o){var d=new cr(o>>>=0);return(v(),Y)[d.Wc+12>>>0]==0&&(La(d,!0),Tn--),qa(d,!1),Sn.push(d),Ls(o)}var Gt=0,Tm=()=>{le(0,0);var o=Sn.pop();Us(o.gd),Gt=0};function La(o,d){d=d?1:0,(v(),Y)[o.Wc+12>>>0]=d}function qa(o,d){d=d?1:0,(v(),Y)[o.Wc+13>>>0]=d}class cr{constructor(d){this.gd=d,this.Wc=d-24}}var pr=o=>{var d=Gt;if(!d)return tn(0),0;var m=new cr(d);(v(),P)[m.Wc+16>>>2>>>0]=d;var h=(v(),P)[m.Wc+4>>>2>>>0];if(!h)return tn(0),d;for(var $ of o){if($===0||$===h)break;if(Ps($,h,m.Wc+16))return tn($),d}return tn(h),d};function Im(){return pr([])}function Em(o){return pr([o>>>0])}function Am(o,d,m,h){return pr([o>>>0,d>>>0,m>>>0,h>>>0])}var Cm=()=>{var o=Sn.pop();o||$e("no exception to throw");var d=o.gd;throw(v(),Y)[o.Wc+13>>>0]==0&&(Sn.push(o),qa(o,!0),La(o,!1),Tn++),Er(d),Gt=d};function zm(o,d,m){var h=new cr(o>>>=0);throw d>>>=0,m>>>=0,(v(),P)[h.Wc+16>>>2>>>0]=0,(v(),P)[h.Wc+4>>>2>>>0]=d,(v(),P)[h.Wc+8>>>2>>>0]=m,Er(o),Tn++,Gt=o}var Om=()=>Tn;function Wa(o,d,m,h){return i?be(2,1,o,d,m,h):Ga(o,d,m,h)}function Ga(o,d,m,h){if(o>>>=0,d>>>=0,m>>>=0,h>>>=0,!globalThis.SharedArrayBuffer)return 6;var $=[];return i&&$.length===0?Wa(o,d,m,h):(o={Od:m,Uc:o,ed:h,md:$},i?(o.Vc="spawnThread",postMessage(o,$),0):kn(o))}function Mm(o){throw Gt||=o>>>0,Gt}var Fa=globalThis.TextDecoder&&new TextDecoder,Va=(o,d,m,h)=>{if(m=d+m,h)return m;for(;o[d]&&!(d>=m);)++d;return d},Ha=(o,d=0,m,h)=>{if(16<(m=Va(o,d>>>=0,m,h))-d&&o.buffer&&Fa)return Fa.decode(o.buffer instanceof ArrayBuffer?o.subarray(d,m):o.slice(d,m));for(h="";d<m;){var $=o[d++];if(128&$){var I=63&o[d++];if((224&$)==192)h+=String.fromCharCode((31&$)<<6|I);else{var C=63&o[d++];65536>($=(240&$)==224?(15&$)<<12|I<<6|C:(7&$)<<18|I<<12|C<<6|63&o[d++])?h+=String.fromCharCode($):($-=65536,h+=String.fromCharCode(55296|$>>10,56320|1023&$))}}else h+=String.fromCharCode($)}return h},Te=(o,d,m)=>(o>>>=0)?Ha((v(),W),o,d,m):"";function ja(o,d,m){return i?be(3,1,o,d,m):0}function Ka(o,d){if(i)return be(4,1,o,d)}function Xa(o,d){if(i)return be(5,1,o,d)}function Ya(o,d,m){if(i)return be(6,1,o,d,m)}function Za(o,d,m){return i?be(7,1,o,d,m):0}function Qa(o,d){if(i)return be(8,1,o,d)}function Ja(o,d,m){if(i)return be(9,1,o,d,m)}function es(o,d,m,h){if(i)return be(10,1,o,d,m,h)}function ts(o,d,m,h){if(i)return be(11,1,o,d,m,h)}function ns(o,d,m,h){if(i)return be(12,1,o,d,m,h)}function rs(o){if(i)return be(13,1,o)}function is(o,d){if(i)return be(14,1,o,d)}function as(o,d,m){if(i)return be(15,1,o,d,m)}var Rm=()=>$e(""),Ye=o=>{o>>>=0;for(var d="";;){var m=(v(),W)[o++>>>0];if(!m)return d;d+=String.fromCharCode(m)}},fr={},hr={},Bm={},Ft=class extends Error{constructor(o){super(o),this.name="BindingError"}};function tt(o,d,m={}){return(function(h,$,I={}){var C=$.name;if(!h)throw new Ft(`type "${C}" must have a positive integer typeid pointer`);if(hr.hasOwnProperty(h)){if(I.Bd)return;throw new Ft(`Cannot register type '${C}' twice`)}hr[h]=$,delete Bm[h],fr.hasOwnProperty(h)&&($=fr[h],delete fr[h],$.forEach(B=>B()))})(o,d,m)}var ss=(o,d,m)=>{switch(d){case 1:return m?h=>(v(),Y)[h>>>0]:h=>(v(),W)[h>>>0];case 2:return m?h=>(v(),H)[h>>>1>>>0]:h=>(v(),oe)[h>>>1>>>0];case 4:return m?h=>(v(),O)[h>>>2>>>0]:h=>(v(),P)[h>>>2>>>0];case 8:return m?h=>(v(),Z)[h>>>3>>>0]:h=>(v(),ie)[h>>>3>>>0];default:throw new TypeError(`invalid integer width (${d}): ${o}`)}};function Nm(o,d,m,h,$){o>>>=0,m>>>=0,d=Ye(d>>>0);let I=C=>C;if(h=h===0n){let C=8*m;I=B=>BigInt.asUintN(C,B),$=I($)}tt(o,{name:d,Rc:I,Yc:(C,B)=>(typeof B=="number"&&(B=BigInt(B)),B),Xc:ss(d,m,!h),Zc:null})}function Dm(o,d,m,h){tt(o>>>=0,{name:d=Ye(d>>>0),Rc:function($){return!!$},Yc:function($,I){return I?m:h},Xc:function($){return this.Rc((v(),W)[$>>>0])},Zc:null})}var os=[],St=[0,1,,1,null,1,!0,1,!1,1];function mr(o){9<(o>>>=0)&&--St[o+1]===0&&(St[o]=void 0,os.push(o))}var Ue=o=>{if(!o)throw new Ft(`Cannot use deleted val. handle = ${o}`);return St[o]},We=o=>{switch(o){case void 0:return 2;case null:return 4;case!0:return 6;case!1:return 8;default:let d=os.pop()||St.length;return St[d]=o,St[d+1]=1,d}};function gr(o){return this.Rc((v(),P)[o>>>2>>>0])}var Um={name:"emscripten::val",Rc:o=>{var d=Ue(o);return mr(o),d},Yc:(o,d)=>We(d),Xc:gr,Zc:null};function Pm(o){return tt(o>>>0,Um)}var Lm=(o,d)=>{switch(d){case 4:return function(m){return this.Rc((v(),ee)[m>>>2>>>0])};case 8:return function(m){return this.Rc((v(),te)[m>>>3>>>0])};default:throw new TypeError(`invalid float width (${d}): ${o}`)}};function qm(o,d,m){m>>>=0,tt(o>>>=0,{name:d=Ye(d>>>0),Rc:h=>h,Yc:(h,$)=>$,Xc:Lm(d,m),Zc:null})}function Wm(o,d,m,h,$){o>>>=0,m>>>=0,d=Ye(d>>>0);let I=B=>B;if(h===0){var C=32-8*m;I=B=>B<<C>>>C,$=I($)}tt(o,{name:d,Rc:I,Yc:(B,L)=>L,Xc:ss(d,m,h!==0),Zc:null})}function Gm(o,d,m){function h(I){var C=(v(),P)[I>>>2>>>0];return I=(v(),P)[I+4>>>2>>>0],new $((v(),Y).buffer,I,C)}var $=[Int8Array,Uint8Array,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array,BigInt64Array,BigUint64Array][d];tt(o>>>=0,{name:m=Ye(m>>>0),Rc:h,Xc:h},{Bd:!0})}var ct=(o,d,m)=>{var h=(v(),W);if(d>>>=0,0<m){var $=d;m=d+m-1;for(var I=0;I<o.length;++I){var C=o.codePointAt(I);if(127>=C){if(d>=m)break;h[d++>>>0]=C}else if(2047>=C){if(d+1>=m)break;h[d++>>>0]=192|C>>6,h[d++>>>0]=128|63&C}else if(65535>=C){if(d+2>=m)break;h[d++>>>0]=224|C>>12,h[d++>>>0]=128|C>>6&63,h[d++>>>0]=128|63&C}else{if(d+3>=m)break;h[d++>>>0]=240|C>>18,h[d++>>>0]=128|C>>12&63,h[d++>>>0]=128|C>>6&63,h[d++>>>0]=128|63&C,I++}}h[d>>>0]=0,o=d-$}else o=0;return o},In=o=>{for(var d=0,m=0;m<o.length;++m){var h=o.charCodeAt(m);127>=h?d++:2047>=h?d+=2:55296<=h&&57343>=h?(d+=4,++m):d+=3}return d};function Fm(o,d){tt(o>>>=0,{name:d=Ye(d>>>0),Rc(m){var h=(v(),P)[m>>>2>>>0];return h=Te(m+4,h,!0),Qe(m),h},Yc(m,h){h instanceof ArrayBuffer&&(h=new Uint8Array(h));var $=typeof h=="string";if(!($||ArrayBuffer.isView(h)&&h.BYTES_PER_ELEMENT==1))throw new Ft("Cannot pass non-string to std::string");var I=$?In(h):h.length,C=en(4+I+1),B=C+4;return(v(),P)[C>>>2>>>0]=I,$?ct(h,B,I+1):(v(),W).set(h,B>>>0),m!==null&&m.push(Qe,C),C},Xc:gr,Zc(m){Qe(m)}})}var us=globalThis.TextDecoder?new TextDecoder("utf-16le"):void 0,Vm=(o,d,m)=>{if(o>>>=1,16<(d=Va((v(),oe),o,d/2,m))-o&&us)return us.decode((v(),oe).slice(o,d));for(m="";o<d;++o){var h=(v(),oe)[o>>>0];m+=String.fromCharCode(h)}return m},Hm=(o,d,m)=>{if(m??=2147483647,2>m)return 0;var h=d;m=(m-=2)<2*o.length?m/2:o.length;for(var $=0;$<m;++$){var I=o.charCodeAt($);(v(),H)[d>>>1>>>0]=I,d+=2}return(v(),H)[d>>>1>>>0]=0,d-h},jm=o=>2*o.length,Km=(o,d,m)=>{var h="";o>>>=2;for(var $=0;!($>=d/4);$++){var I=(v(),P)[o+$>>>0];if(!I&&!m)break;h+=String.fromCodePoint(I)}return h},Xm=(o,d,m)=>{if(d>>>=0,m??=2147483647,4>m)return 0;var h=d;m=h+m-4;for(var $=0;$<o.length;++$){var I=o.codePointAt($);if(65535<I&&$++,(v(),O)[d>>>2>>>0]=I,(d+=4)+4>m)break}return(v(),O)[d>>>2>>>0]=0,d-h},Ym=o=>{for(var d=0,m=0;m<o.length;++m)65535<o.codePointAt(m)&&m++,d+=4;return d};function Zm(o,d,m){if(o>>>=0,d>>>=0,m=Ye(m>>>=0),d===2)var h=Vm,$=Hm,I=jm;else h=Km,$=Xm,I=Ym;tt(o,{name:m,Rc:C=>{var B=(v(),P)[C>>>2>>>0];return B=h(C+4,B*d,!0),Qe(C),B},Yc:(C,B)=>{if(typeof B!="string")throw new Ft(`Cannot pass non-string to C++ string type ${m}`);var L=I(B),G=en(4+L+d);return(v(),P)[G>>>2>>>0]=L/d,$(B,G+4,L+d),C!==null&&C.push(Qe,G),G},Xc:gr,Zc(C){Qe(C)}})}function Qm(o,d){tt(o>>>=0,{Cd:!0,name:d=Ye(d>>>0),Rc:()=>{},Yc:()=>{}})}function Jm(o){Sr(o>>>0,!r,1,!n,131072,!1),Da()}var En=o=>{if(!A)try{if(o(),!(0<ut))try{i?Bn()&&Tr(y):dr(y)}catch(d){d instanceof Ae||d=="unwind"||c(0,d)}}catch(d){d instanceof Ae||d=="unwind"||c(0,d)}},eg=!Atomics.waitAsync||globalThis.navigator?.userAgent&&91>Number((navigator.userAgent.match(/Chrom(e|ium)\/([0-9]+)\./)||[])[2]);function yr(o){o>>>=0,eg||(Atomics.waitAsync((v(),O),o>>>2,o).value.then(An),o+=128,Atomics.store((v(),O),o>>>2,1))}var An=()=>En(()=>{var o=Bn();o&&(yr(o),Ns())});function tg(o,d){(o>>>=0)==d>>>0?setTimeout(An):i?postMessage({bd:o,Vc:"checkMailbox"}):(o=kt[o])&&o.postMessage({Vc:"checkMailbox"})}var _r=[];function ng(o,d,m,h,$){for(d>>>=0,$>>>=0,_r.length=0,m=$>>>3,h=$+h>>>3;m<h;){var I;I=(v(),Z)[m++>>>0]?(v(),Z)[m++>>>0]:(v(),te)[m++>>>0],_r.push(I)}return(d?Cr[d]:jg[o])(..._r)}var rg=()=>{ut=0};function ig(o){o>>>=0,i?postMessage({Vc:"cleanupThread",Qd:o}):Na(kt[o])}function ag(o){}var Cn=o=>{try{o()}catch(d){$e(d)}};function sg(o){var d=(...m)=>{zn.push(o);try{return o(...m)}finally{A||(zn.pop(),Ze&&pt===1&&zn.length===0&&(pt=0,ut+=1,Cn(To),typeof Fibers<"u"&&Fibers.de()))}};return cs.set(o,d),d}var pt=0,Ze=null,ls=0,zn=[],br=new Map,ds=new Map,cs=new Map,og=0,wr=null,ug=[],ps=o=>(function(d){if(!A){if(pt===0){var m=!1,h=!1;d(($=0)=>{if(!A&&(ls=$,m=!0,h)){pt=2,Cn(()=>Io(Ze)),typeof MainLoop<"u"&&MainLoop.xd&&MainLoop.resume(),$=!1;try{var I=(function(){var L=(v(),O)[Ze+8>>>2>>>0];return L=ds.get(L),L=cs.get(L),--ut,L()})()}catch(L){I=L,$=!0}var C=!1;if(!Ze){var B=wr;B&&(wr=null,($?B.reject:B.resolve)(I),C=!0)}if($&&!C)throw I}}),h=!0,m||(pt=1,Ze=(function(){var $=en(65548),I=$+12;if((v(),P)[$>>>2>>>0]=I,(v(),P)[$+4>>>2>>>0]=I+65536,I=zn[0],!br.has(I)){var C=og++;br.set(I,C),ds.set(C,I)}return I=br.get(I),(v(),O)[$+8>>>2>>>0]=I,$})(),typeof MainLoop<"u"&&MainLoop.xd&&MainLoop.pause(),Cn(()=>So(Ze)))}else pt===2?(pt=0,Cn(Eo),Qe(Ze),Ze=null,ug.forEach(En)):$e(`invalid state: ${pt}`);return ls}})(d=>{o().then(d)});function lg(o){return o>>>=0,ps(async()=>{var d=await Ue(o);return We(d)})}var $r=[],dg=o=>{var d=$r.length;return $r.push(o),d},cg=(o,d)=>{for(var m=Array(o),h=0;h<o;++h){var $=h,I=(v(),P)[d+4*h>>>2>>>0],C=hr[I];if(C===void 0)throw o=`parameter ${h}`,I=Cs(I),d=Ye(I),Qe(I),new Ft(`${o} has unknown type ${d}`);m[$]=C}return m},pg=(o,d,m)=>{var h=[];return o=o(h,m),h.length&&((v(),P)[d>>>2>>>0]=We(h)),o},fg={},On=o=>{var d=fg[o];return d===void 0?Ye(o):d};function hg(o,d,m){var[h,...$]=cg(o,d>>>0);d=h.Yc.bind(h);var I=$.map(L=>L.Xc.bind(L));o--;var C={toValue:Ue};switch(o=I.map((L,G)=>{var ae=`argFromPtr${G}`;return C[ae]=L,`${ae}(args${G?"+"+8*G:""})`}),m){case 0:var B="toValue(handle)";break;case 2:B="new (toValue(handle))";break;case 3:B="";break;case 1:C.getStringOrSymbol=On,B="toValue(handle)[getStringOrSymbol(methodName)]"}return B+=`(${o})`,h.Cd||(C.toReturnWire=d,C.emval_returnValue=pg,B=`return emval_returnValue(toReturnWire, destructorsRef, ${B})`),B=`return function (handle, methodName, destructorsRef, args) {
  ${B}
  }`,m=new Function(Object.keys(C),B)(...Object.values(C)),B=`methodCaller<(${$.map(L=>L.name)}) => ${h.name}>`,dg(Object.defineProperty(m,"name",{value:B}))}function mg(o,d){return d>>>=0,(o=Ue(o>>>0))==Ue(d)}function gg(o){return(o>>>=0)?(o=On(o),We(globalThis[o])):We(globalThis)}function yg(o){return o=On(o>>>0),We(t[o])}function _g(o,d){return d>>>=0,o=Ue(o>>>0),d=Ue(d),We(o[d])}function bg(o){9<(o>>>=0)&&(St[o+1]+=1)}function fs(o,d,m,h,$){return $r[o>>>0](d>>>0,m>>>0,h>>>0,$>>>0)}function wg(o,d,m,h,$){return fs(o>>>0,d>>>0,m>>>0,h>>>0,$>>>0)}function $g(){return We([])}function xg(o){o=Ue(o>>>0);for(var d=Array(o.length),m=0;m<o.length;m++)d[m]=o[m];return We(d)}function vg(o){return We(On(o>>>0))}function kg(){return We({})}function Sg(o){for(var d=Ue(o>>>=0);d.length;){var m=d.pop();d.pop()(m)}mr(o)}function Tg(o,d,m){d>>>=0,m>>>=0,o=Ue(o>>>0),d=Ue(d),m=Ue(m),o[d]=m}function Ig(o,d){o=-9007199254740992>o||9007199254740992<o?NaN:Number(o),d>>>=0,o=new Date(1e3*o),(v(),O)[d>>>2>>>0]=o.getUTCSeconds(),(v(),O)[d+4>>>2>>>0]=o.getUTCMinutes(),(v(),O)[d+8>>>2>>>0]=o.getUTCHours(),(v(),O)[d+12>>>2>>>0]=o.getUTCDate(),(v(),O)[d+16>>>2>>>0]=o.getUTCMonth(),(v(),O)[d+20>>>2>>>0]=o.getUTCFullYear()-1900,(v(),O)[d+24>>>2>>>0]=o.getUTCDay(),o=(o.getTime()-Date.UTC(o.getUTCFullYear(),0,1,0,0,0,0))/864e5|0,(v(),O)[d+28>>>2>>>0]=o}var hs=o=>o%4==0&&(o%100!=0||o%400==0),ms=[0,31,60,91,121,152,182,213,244,274,305,335],gs=[0,31,59,90,120,151,181,212,243,273,304,334];function Eg(o,d){o=-9007199254740992>o||9007199254740992<o?NaN:Number(o),d>>>=0,o=new Date(1e3*o),(v(),O)[d>>>2>>>0]=o.getSeconds(),(v(),O)[d+4>>>2>>>0]=o.getMinutes(),(v(),O)[d+8>>>2>>>0]=o.getHours(),(v(),O)[d+12>>>2>>>0]=o.getDate(),(v(),O)[d+16>>>2>>>0]=o.getMonth(),(v(),O)[d+20>>>2>>>0]=o.getFullYear()-1900,(v(),O)[d+24>>>2>>>0]=o.getDay();var m=(hs(o.getFullYear())?ms:gs)[o.getMonth()]+o.getDate()-1|0;(v(),O)[d+28>>>2>>>0]=m,(v(),O)[d+36>>>2>>>0]=-60*o.getTimezoneOffset(),m=new Date(o.getFullYear(),6,1).getTimezoneOffset();var h=new Date(o.getFullYear(),0,1).getTimezoneOffset();o=0|(m!=h&&o.getTimezoneOffset()==Math.min(h,m)),(v(),O)[d+32>>>2>>>0]=o}function Ag(o){o>>>=0;var d=new Date((v(),O)[o+20>>>2>>>0]+1900,(v(),O)[o+16>>>2>>>0],(v(),O)[o+12>>>2>>>0],(v(),O)[o+8>>>2>>>0],(v(),O)[o+4>>>2>>>0],(v(),O)[o>>>2>>>0],0),m=(v(),O)[o+32>>>2>>>0],h=d.getTimezoneOffset(),$=new Date(d.getFullYear(),6,1).getTimezoneOffset(),I=new Date(d.getFullYear(),0,1).getTimezoneOffset(),C=Math.min(I,$);return 0>m?(v(),O)[o+32>>>2>>>0]=+($!=I&&C==h):0<m!=(C==h)&&($=Math.max(I,$),d.setTime(d.getTime()+6e4*((0<m?C:$)-h))),(v(),O)[o+24>>>2>>>0]=d.getDay(),m=(hs(d.getFullYear())?ms:gs)[d.getMonth()]+d.getDate()-1|0,(v(),O)[o+28>>>2>>>0]=m,(v(),O)[o>>>2>>>0]=d.getSeconds(),(v(),O)[o+4>>>2>>>0]=d.getMinutes(),(v(),O)[o+8>>>2>>>0]=d.getHours(),(v(),O)[o+12>>>2>>>0]=d.getDate(),(v(),O)[o+16>>>2>>>0]=d.getMonth(),(v(),O)[o+20>>>2>>>0]=d.getYear(),o=d.getTime(),BigInt(isNaN(o)?-1:o/1e3)}function ys(o,d,m,h,$,I,C){return i?be(16,1,o,d,m,h,$,I,C):-52}function _s(o,d,m,h,$,I){if(i)return be(17,1,o,d,m,h,$,I)}var Jt={},Cg=()=>performance.timeOrigin+performance.now();function bs(o,d){if(i)return be(18,1,o,d);if(Jt[o]&&(clearTimeout(Jt[o].id),delete Jt[o]),!d)return 0;var m=setTimeout(()=>{delete Jt[o],En(()=>Bs(o,performance.timeOrigin+performance.now()))},d);return Jt[o]={id:m,ce:d},0}function zg(o,d,m,h){o>>>=0,d>>>=0,m>>>=0,h>>>=0;var $=new Date().getFullYear(),I=new Date($,0,1).getTimezoneOffset();$=new Date($,6,1).getTimezoneOffset();var C=Math.max(I,$);(v(),P)[o>>>2>>>0]=60*C,(v(),O)[d>>>2>>>0]=+(I!=$),o=(d=B=>{var L=Math.abs(B);return`UTC${0<=B?"-":"+"}${String(Math.floor(L/60)).padStart(2,"0")}${String(L%60).padStart(2,"0")}`})(I),d=d($),$<I?(ct(o,m,17),ct(d,h,17)):(ct(o,h,17),ct(d,m,17))}var Og=()=>Date.now(),Mg=1;function Rg(o,d,m){if(m>>>=0,!(0<=o&&3>=o))return 28;if(o===0)o=Date.now();else{if(!Mg)return 52;o=performance.timeOrigin+performance.now()}return o=Math.round(1e6*o),(v(),Z)[m>>>3>>>0]=BigInt(o),0}var xr=[],ws=(o,d)=>{xr.length=0;for(var m;m=(v(),W)[o++>>>0];){var h=m!=105;d+=(h&=m!=112)&&d%8?4:0,xr.push(m==112?(v(),P)[d>>>2>>>0]:m==106?(v(),Z)[d>>>3>>>0]:m==105?(v(),O)[d>>>2>>>0]:(v(),te)[d>>>3>>>0]),d+=h?8:4}return xr};function Bg(o,d,m){return o>>>=0,d=ws(d>>>0,m>>>0),Cr[o](...d)}function Ng(o,d,m){return o>>>=0,d=ws(d>>>0,m>>>0),Cr[o](...d)}var Dg=()=>{};function Ug(o,d){return E(Te(o>>>0,d>>>0))}var Pg=()=>{throw ut+=1,"unwind"};function Lg(){return 4294901760}var qg=()=>navigator.hardwareConcurrency,Tt={},Mn=o=>{var d;return(d=/\bwasm-function\[\d+\]:(0x[0-9a-f]+)/.exec(o))?+d[1]:(d=/:(\d+):\d+(?:\)|$)/.exec(o))?2147483648|+d[1]:0},$s=o=>{for(var d of o)(o=Mn(d))&&(Tt[o]=d)};function Wg(){var o=Error().stack.toString().split(`
`);return o[0]=="Error"&&o.shift(),$s(o),Tt.kd=Mn(o[3]),Tt.Md=o,Tt.kd}function Rn(o){if(!(o=Tt[o>>>0]))return 0;var d;if(d=/^\s+at .*\.wasm\.(.*) \(.*\)$/.exec(o))o=d[1];else if(d=/^\s+at (.*) \(.*\)$/.exec(o))o=d[1];else{if(!(d=/^(.+?)@/.exec(o)))return 0;o=d[1]}Qe(Rn.ld??0),d=In(o)+1;var m=en(d);return m&&ct(o,m,d),Rn.ld=m,Rn.ld}function Gg(o){o>>>=0;var d=(v(),W).length;if(o<=d||4294901760<o)return!1;for(var m=1;4>=m;m*=2){var h=d*(1+.2/m);h=Math.min(h,o+100663296);e:{h=(Math.min(4294901760,65536*Math.ceil(Math.max(o,h)/65536))-dt.buffer.byteLength+65535)/65536|0;try{dt.grow(h),K();var $=1;break e}catch{}$=void 0}if($)return!0}return!1}function Fg(o,d,m){if(o>>>=0,d>>>=0,Tt.kd==o)var h=Tt.Md;else(h=Error().stack.toString().split(`
`))[0]=="Error"&&h.shift(),$s(h);for(var $=3;h[$]&&Mn(h[$])!=o;)++$;for(o=0;o<m&&h[o+$];++o)(v(),O)[d+4*o>>>2>>>0]=Mn(h[o+$]);return o}var vr,kr={},xs=()=>{if(!vr){var o,d={USER:"web_user",LOGNAME:"web_user",PATH:"/",PWD:"/",HOME:"/home/web_user",LANG:(globalThis.navigator?.language??"C").replace("-","_")+".UTF-8",_:"./this.program"};for(o in kr)kr[o]===void 0?delete d[o]:d[o]=kr[o];var m=[];for(o in d)m.push(`${o}=${d[o]}`);vr=m}return vr};function vs(o,d){if(i)return be(19,1,o,d);o>>>=0,d>>>=0;var m,h=0,$=0;for(m of xs()){var I=d+h;(v(),P)[o+$>>>2>>>0]=I,h+=ct(m,I,1/0)+1,$+=4}return 0}function ks(o,d){if(i)return be(20,1,o,d);o>>>=0,d>>>=0;var m=xs();for(var h of((v(),P)[o>>>2>>>0]=m.length,o=0,m))o+=In(h)+1;return(v(),P)[d>>>2>>>0]=o,0}function Ss(o){return i?be(21,1,o):52}function Ts(o,d,m,h,$){return i?be(22,1,o,d,m,h,$):52}function Is(o,d,m,h){return i?be(23,1,o,d,m,h):52}function Es(o,d,m,h){return i?be(24,1,o,d,m,h):70}var Vg=[null,[],[]];function As(o,d,m,h){if(i)return be(25,1,o,d,m,h);d>>>=0,m>>>=0,h>>>=0;for(var $=0,I=0;I<m;I++){var C=(v(),P)[d>>>2>>>0],B=(v(),P)[d+4>>>2>>>0];d+=8;for(var L=0;L<B;L++){var G=o,ae=(v(),W)[C+L>>>0],ce=Vg[G];ae===0||ae===10?((G===1?S:E)(Ha(ce)),ce.length=0):ce.push(ae)}$+=B}return(v(),P)[h>>>2>>>0]=$,0}function Hg(o){return o>>>0}i||(function(){for(var o=t.numThreads-1;o--;)Pa();ve.push(async()=>{var d=(async function(){if(!i)return Promise.all(lt.map(Ua))})();Re++,await d,--Re==0&&vt&&(d=vt,vt=null,d())})})(),i||(dt=new WebAssembly.Memory({initial:256,maximum:65536,shared:!0}),K()),t.wasmBinary&&(g=t.wasmBinary),t.stackSave=()=>ue(),t.stackRestore=o=>se(o),t.stackAlloc=o=>Ir(o),t.setValue=function(o,d,m="i8"){switch(m.endsWith("*")&&(m="*"),m){case"i1":case"i8":(v(),Y)[o>>>0]=d;break;case"i16":(v(),H)[o>>>1>>>0]=d;break;case"i32":(v(),O)[o>>>2>>>0]=d;break;case"i64":(v(),Z)[o>>>3>>>0]=BigInt(d);break;case"float":(v(),ee)[o>>>2>>>0]=d;break;case"double":(v(),te)[o>>>3>>>0]=d;break;case"*":(v(),P)[o>>>2>>>0]=d;break;default:$e(`invalid type for setValue: ${m}`)}},t.getValue=function(o,d="i8"){switch(d.endsWith("*")&&(d="*"),d){case"i1":case"i8":return(v(),Y)[o>>>0];case"i16":return(v(),H)[o>>>1>>>0];case"i32":return(v(),O)[o>>>2>>>0];case"i64":return(v(),Z)[o>>>3>>>0];case"float":return(v(),ee)[o>>>2>>>0];case"double":return(v(),te)[o>>>3>>>0];case"*":return(v(),P)[o>>>2>>>0];default:$e(`invalid type for getValue: ${d}`)}},t.UTF8ToString=Te,t.stringToUTF8=ct,t.lengthBytesUTF8=In;var Cs,zs,Bn,Qe,en,Sr,Os,Ms,Rs,Tr,Bs,Ns,le,tn,Ds,se,Ir,ue,Us,Er,Ps,Ls,qs,Ar,Ws,Gs,Fs,Vs,Hs,js,Ks,Xs,Ys,Zs,Qs,Js,eo,to,no,ro,io,ao,so,oo,uo,lo,co,po,fo,ho,mo,go,yo,_o,bo,wo,$o,xo,vo,ko,So,To,Io,Eo,nt,jg=[lr,Ra,Wa,ja,Ka,Xa,Ya,Za,Qa,Ja,es,ts,ns,rs,is,as,ys,_s,bs,vs,ks,Ss,Ts,Is,Es,As],Cr={1086876:(o,d,m,h,$)=>{if(t===void 0||!t.ad)return 1;if((o=Te(Number(o>>>0))).startsWith("./")&&(o=o.substring(2)),!(o=t.ad.get(o)))return 2;if(d=Number(d>>>0),m=Number(m>>>0),h=Number(h>>>0),d+m>o.byteLength)return 3;try{let I=o.subarray(d,d+m);switch($){case 0:(v(),W).set(I,h>>>0);break;case 1:t.Td?t.Td(h,I):t.Ld(h,I);break;default:return 4}return 0}catch{return 4}},1087700:(o,d,m)=>{t.wd(o,(v(),W).subarray(d>>>0,d+m>>>0))},1087764:()=>t.Vd(),1087806:o=>{t.vd(o)},1087843:()=>{t.Ed()},1087874:()=>{t.Fd()},1087903:()=>{t.Jd()},1087928:o=>t.Dd(o),1087961:o=>t.Hd(o),1087993:(o,d,m)=>{t.jd(Number(o),Number(d),Number(m),!0)},1088056:(o,d,m)=>{t.jd(Number(o),Number(d),Number(m))},1088113:()=>typeof wasmOffsetConverter<"u",1088170:o=>{t.bc("Abs",o,void 0)},1088221:o=>{t.bc("Neg",o,void 0)},1088272:o=>{t.bc("Floor",o,void 0)},1088325:o=>{t.bc("Ceil",o,void 0)},1088377:o=>{t.bc("Reciprocal",o,void 0)},1088435:o=>{t.bc("Sqrt",o,void 0)},1088487:o=>{t.bc("Exp",o,void 0)},1088538:o=>{t.bc("Erf",o,void 0)},1088589:o=>{t.bc("Sigmoid",o,void 0)},1088644:(o,d,m)=>{t.bc("HardSigmoid",o,{alpha:d,beta:m})},1088723:o=>{t.bc("HardSwish",o,void 0)},1088780:o=>{t.bc("Log",o,void 0)},1088831:o=>{t.bc("Sin",o,void 0)},1088882:o=>{t.bc("Cos",o,void 0)},1088933:o=>{t.bc("Tan",o,void 0)},1088984:o=>{t.bc("Asin",o,void 0)},1089036:o=>{t.bc("Acos",o,void 0)},1089088:o=>{t.bc("Atan",o,void 0)},1089140:o=>{t.bc("Sinh",o,void 0)},1089192:o=>{t.bc("Cosh",o,void 0)},1089244:o=>{t.bc("Asinh",o,void 0)},1089297:o=>{t.bc("Acosh",o,void 0)},1089350:o=>{t.bc("Atanh",o,void 0)},1089403:o=>{t.bc("Tanh",o,void 0)},1089455:o=>{t.bc("Not",o,void 0)},1089506:(o,d,m)=>{t.bc("Clip",o,{min:d,max:m})},1089575:o=>{t.bc("Clip",o,void 0)},1089627:(o,d)=>{t.bc("Elu",o,{alpha:d})},1089685:o=>{t.bc("Gelu",o,void 0)},1089737:o=>{t.bc("Relu",o,void 0)},1089789:(o,d)=>{t.bc("LeakyRelu",o,{alpha:d})},1089853:(o,d)=>{t.bc("ThresholdedRelu",o,{alpha:d})},1089923:(o,d)=>{t.bc("Cast",o,{to:d})},1089981:o=>{t.bc("Add",o,void 0)},1090032:o=>{t.bc("Sub",o,void 0)},1090083:o=>{t.bc("Mul",o,void 0)},1090134:o=>{t.bc("Div",o,void 0)},1090185:o=>{t.bc("Pow",o,void 0)},1090236:o=>{t.bc("Equal",o,void 0)},1090289:o=>{t.bc("Greater",o,void 0)},1090344:o=>{t.bc("GreaterOrEqual",o,void 0)},1090406:o=>{t.bc("Less",o,void 0)},1090458:o=>{t.bc("LessOrEqual",o,void 0)},1090517:(o,d,m,h,$)=>{t.bc("ReduceMean",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1090692:(o,d,m,h,$)=>{t.bc("ReduceMax",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1090866:(o,d,m,h,$)=>{t.bc("ReduceMin",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1091040:(o,d,m,h,$)=>{t.bc("ReduceProd",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1091215:(o,d,m,h,$)=>{t.bc("ReduceSum",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1091389:(o,d,m,h,$)=>{t.bc("ReduceL1",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1091562:(o,d,m,h,$)=>{t.bc("ReduceL2",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1091735:(o,d,m,h,$)=>{t.bc("ReduceLogSum",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1091912:(o,d,m,h,$)=>{t.bc("ReduceSumSquare",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1092092:(o,d,m,h,$)=>{t.bc("ReduceLogSumExp",o,{keepDims:!!d,noopWithEmptyAxes:!!m,axes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1092272:o=>{t.bc("Where",o,void 0)},1092325:(o,d,m)=>{t.bc("Transpose",o,{perm:d?Array.from((v(),O).subarray(Number(d)>>>0,Number(m)>>>0)):[]})},1092449:(o,d,m,h)=>{t.bc("DepthToSpace",o,{blocksize:d,mode:Te(m),format:h?"NHWC":"NCHW"})},1092582:(o,d,m,h)=>{t.bc("DepthToSpace",o,{blocksize:d,mode:Te(m),format:h?"NHWC":"NCHW"})},1092715:(o,d,m,h)=>{t.bc("DFT",o,{axis:d,inverse:m,onesided:h})},1092807:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e,ft)=>{t.bc("ConvTranspose",o,{format:L?"NHWC":"NCHW",autoPad:d,dilations:[m],group:h,kernelShape:[$],pads:[I,C],strides:[B],wIsConst:()=>!!(v(),Y)[G>>>0],outputPadding:ae?Array.from((v(),O).subarray(Number(ae)>>>0,Number(ce)>>>0)):[],outputShape:ge?Array.from((v(),O).subarray(Number(ge)>>>0,Number(_e)>>>0)):[],activation:Te(ft)})},1093240:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e)=>{t.bc("ConvTranspose",o,{format:B?"NHWC":"NCHW",autoPad:d,dilations:Array.from((v(),O).subarray(Number(m)>>>0,(Number(m)>>>0)+2>>>0)),group:h,kernelShape:Array.from((v(),O).subarray(Number($)>>>0,(Number($)>>>0)+2>>>0)),pads:Array.from((v(),O).subarray(Number(I)>>>0,(Number(I)>>>0)+4>>>0)),strides:Array.from((v(),O).subarray(Number(C)>>>0,(Number(C)>>>0)+2>>>0)),wIsConst:()=>!!(v(),Y)[L>>>0],outputPadding:G?Array.from((v(),O).subarray(Number(G)>>>0,Number(ae)>>>0)):[],outputShape:ce?Array.from((v(),O).subarray(Number(ce)>>>0,Number(ge)>>>0)):[],activation:Te(_e)})},1093901:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e,ft)=>{t.bc("ConvTranspose",o,{format:L?"NHWC":"NCHW",autoPad:d,dilations:[m],group:h,kernelShape:[$],pads:[I,C],strides:[B],wIsConst:()=>!!(v(),Y)[G>>>0],outputPadding:ae?Array.from((v(),O).subarray(Number(ae)>>>0,Number(ce)>>>0)):[],outputShape:ge?Array.from((v(),O).subarray(Number(ge)>>>0,Number(_e)>>>0)):[],activation:Te(ft)})},1094334:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e)=>{t.bc("ConvTranspose",o,{format:B?"NHWC":"NCHW",autoPad:d,dilations:Array.from((v(),O).subarray(Number(m)>>>0,(Number(m)>>>0)+2>>>0)),group:h,kernelShape:Array.from((v(),O).subarray(Number($)>>>0,(Number($)>>>0)+2>>>0)),pads:Array.from((v(),O).subarray(Number(I)>>>0,(Number(I)>>>0)+4>>>0)),strides:Array.from((v(),O).subarray(Number(C)>>>0,(Number(C)>>>0)+2>>>0)),wIsConst:()=>!!(v(),Y)[L>>>0],outputPadding:G?Array.from((v(),O).subarray(Number(G)>>>0,Number(ae)>>>0)):[],outputShape:ce?Array.from((v(),O).subarray(Number(ce)>>>0,Number(ge)>>>0)):[],activation:Te(_e)})},1094995:(o,d)=>{t.bc("GlobalAveragePool",o,{format:d?"NHWC":"NCHW"})},1095086:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e)=>{t.bc("AveragePool",o,{format:_e?"NHWC":"NCHW",auto_pad:d,ceil_mode:m,count_include_pad:h,storage_order:$,dilations:I?Array.from((v(),O).subarray(Number(I)>>>0,Number(C)>>>0)):[],kernel_shape:B?Array.from((v(),O).subarray(Number(B)>>>0,Number(L)>>>0)):[],pads:G?Array.from((v(),O).subarray(Number(G)>>>0,Number(ae)>>>0)):[],strides:ce?Array.from((v(),O).subarray(Number(ce)>>>0,Number(ge)>>>0)):[]})},1095565:(o,d)=>{t.bc("GlobalAveragePool",o,{format:d?"NHWC":"NCHW"})},1095656:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e)=>{t.bc("AveragePool",o,{format:_e?"NHWC":"NCHW",auto_pad:d,ceil_mode:m,count_include_pad:h,storage_order:$,dilations:I?Array.from((v(),O).subarray(Number(I)>>>0,Number(C)>>>0)):[],kernel_shape:B?Array.from((v(),O).subarray(Number(B)>>>0,Number(L)>>>0)):[],pads:G?Array.from((v(),O).subarray(Number(G)>>>0,Number(ae)>>>0)):[],strides:ce?Array.from((v(),O).subarray(Number(ce)>>>0,Number(ge)>>>0)):[]})},1096135:(o,d)=>{t.bc("GlobalMaxPool",o,{format:d?"NHWC":"NCHW"})},1096222:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e)=>{t.bc("MaxPool",o,{format:_e?"NHWC":"NCHW",auto_pad:d,ceil_mode:m,count_include_pad:h,storage_order:$,dilations:I?Array.from((v(),O).subarray(Number(I)>>>0,Number(C)>>>0)):[],kernel_shape:B?Array.from((v(),O).subarray(Number(B)>>>0,Number(L)>>>0)):[],pads:G?Array.from((v(),O).subarray(Number(G)>>>0,Number(ae)>>>0)):[],strides:ce?Array.from((v(),O).subarray(Number(ce)>>>0,Number(ge)>>>0)):[]})},1096697:(o,d)=>{t.bc("GlobalMaxPool",o,{format:d?"NHWC":"NCHW"})},1096784:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e)=>{t.bc("MaxPool",o,{format:_e?"NHWC":"NCHW",auto_pad:d,ceil_mode:m,count_include_pad:h,storage_order:$,dilations:I?Array.from((v(),O).subarray(Number(I)>>>0,Number(C)>>>0)):[],kernel_shape:B?Array.from((v(),O).subarray(Number(B)>>>0,Number(L)>>>0)):[],pads:G?Array.from((v(),O).subarray(Number(G)>>>0,Number(ae)>>>0)):[],strides:ce?Array.from((v(),O).subarray(Number(ce)>>>0,Number(ge)>>>0)):[]})},1097259:(o,d,m,h,$)=>{t.bc("Gemm",o,{alpha:d,beta:m,transA:h,transB:$})},1097363:o=>{t.bc("MatMul",o,void 0)},1097417:(o,d,m,h)=>{t.bc("ArgMax",o,{keepDims:!!d,selectLastIndex:!!m,axis:h})},1097525:(o,d,m,h)=>{t.bc("ArgMin",o,{keepDims:!!d,selectLastIndex:!!m,axis:h})},1097633:(o,d)=>{t.bc("Softmax",o,{axis:d})},1097696:(o,d)=>{t.bc("Concat",o,{axis:d})},1097756:(o,d,m,h,$)=>{t.bc("Split",o,{axis:d,numOutputs:m,splitSizes:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1097912:o=>{t.bc("Expand",o,void 0)},1097966:(o,d)=>{t.bc("Gather",o,{axis:Number(d)})},1098037:(o,d)=>{t.bc("GatherElements",o,{axis:Number(d)})},1098116:(o,d)=>{t.bc("GatherND",o,{batch_dims:Number(d)})},1098195:(o,d,m,h,$,I,C,B,L,G,ae)=>{t.bc("Resize",o,{antialias:d,axes:m?Array.from((v(),O).subarray(Number(m)>>>0,Number(h)>>>0)):[],coordinateTransformMode:Te($),cubicCoeffA:I,excludeOutside:C,extrapolationValue:B,keepAspectRatioPolicy:Te(L),mode:Te(G),nearestMode:Te(ae)})},1098557:(o,d,m,h,$,I,C)=>{t.bc("Slice",o,{starts:d?Array.from((v(),O).subarray(Number(d)>>>0,Number(m)>>>0)):[],ends:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[],axes:I?Array.from((v(),O).subarray(Number(I)>>>0,Number(C)>>>0)):[]})},1098821:o=>{t.bc("Tile",o,void 0)},1098873:(o,d,m)=>{t.bc("InstanceNormalization",o,{epsilon:d,format:m?"NHWC":"NCHW"})},1098987:(o,d,m)=>{t.bc("InstanceNormalization",o,{epsilon:d,format:m?"NHWC":"NCHW"})},1099101:o=>{t.bc("Range",o,void 0)},1099154:(o,d)=>{t.bc("Einsum",o,{equation:Te(d)})},1099235:(o,d,m,h,$)=>{t.bc("Pad",o,{mode:d,value:m,pads:h?Array.from((v(),O).subarray(Number(h)>>>0,Number($)>>>0)):[]})},1099378:(o,d,m,h,$,I)=>{t.bc("BatchNormalization",o,{epsilon:d,momentum:m,spatial:!!$,trainingMode:!!h,format:I?"NHWC":"NCHW"})},1099547:(o,d,m,h,$,I)=>{t.bc("BatchNormalization",o,{epsilon:d,momentum:m,spatial:!!$,trainingMode:!!h,format:I?"NHWC":"NCHW"})},1099716:(o,d,m)=>{t.bc("CumSum",o,{exclusive:Number(d),reverse:Number(m)})},1099813:(o,d,m)=>{t.bc("DequantizeLinear",o,{axis:d,blockSize:m})},1099903:(o,d,m,h,$)=>{t.bc("GridSample",o,{align_corners:d,mode:Te(m),padding_mode:Te(h),format:$?"NHWC":"NCHW"})},1100073:(o,d,m,h,$)=>{t.bc("GridSample",o,{align_corners:d,mode:Te(m),padding_mode:Te(h),format:$?"NHWC":"NCHW"})},1100243:(o,d)=>{t.bc("ScatterND",o,{reduction:Te(d)})},1100328:(o,d,m,h,$,I,C,B,L)=>{t.bc("Attention",o,{numHeads:d,isUnidirectional:m,maskFilterValue:h,scale:$,doRotary:I,qkvHiddenSizes:C?Array.from((v(),O).subarray(Number(B)>>>0,Number(B)+C>>>0)):[],pastPresentShareBuffer:!!L})},1100600:o=>{t.bc("BiasAdd",o,void 0)},1100655:o=>{t.bc("BiasSplitGelu",o,void 0)},1100716:o=>{t.bc("FastGelu",o,void 0)},1100772:(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e,ft,zr)=>{t.bc("Conv",o,{format:ce?"NHWC":"NCHW",auto_pad:d,dilations:m?Array.from((v(),O).subarray(Number(m)>>>0,Number(h)>>>0)):[],group:$,kernel_shape:I?Array.from((v(),O).subarray(Number(I)>>>0,Number(C)>>>0)):[],pads:B?Array.from((v(),O).subarray(Number(B)>>>0,Number(L)>>>0)):[],strides:G?Array.from((v(),O).subarray(Number(G)>>>0,Number(ae)>>>0)):[],w_is_const:()=>!!(v(),Y)[Number(ge)>>>0],activation:Te(_e),activation_params:ft?Array.from((v(),ee).subarray(Number(ft)>>>0,Number(zr)>>>0)):[]})},1101356:o=>{t.bc("Gelu",o,void 0)},1101408:(o,d,m,h,$,I,C,B,L)=>{t.bc("GroupQueryAttention",o,{numHeads:d,kvNumHeads:m,scale:h,softcap:$,doRotary:I,rotaryInterleaved:C,smoothSoftmax:B,localWindowSize:L})},1101625:(o,d,m,h)=>{t.bc("LayerNormalization",o,{axis:d,epsilon:m,simplified:!!h})},1101736:(o,d,m,h)=>{t.bc("LayerNormalization",o,{axis:d,epsilon:m,simplified:!!h})},1101847:(o,d,m,h,$,I)=>{t.bc("MatMulNBits",o,{k:d,n:m,accuracyLevel:h,bits:$,blockSize:I})},1101974:(o,d,m,h,$,I)=>{t.bc("MultiHeadAttention",o,{numHeads:d,isUnidirectional:m,maskFilterValue:h,scale:$,doRotary:I})},1102133:(o,d)=>{t.bc("QuickGelu",o,{alpha:d})},1102197:(o,d,m,h,$)=>{t.bc("RotaryEmbedding",o,{interleaved:!!d,numHeads:m,rotaryEmbeddingDim:h,scale:$})},1102336:(o,d,m)=>{t.bc("SkipLayerNormalization",o,{epsilon:d,simplified:!!m})},1102438:(o,d,m)=>{t.bc("SkipLayerNormalization",o,{epsilon:d,simplified:!!m})},1102540:(o,d,m,h)=>{t.bc("GatherBlockQuantized",o,{gatherAxis:d,quantizeAxis:m,blockSize:h})},1102661:o=>{t.Id(o)},1102695:(o,d)=>t.Kd(Number(o),Number(d),t.$c.Nd,t.$c.errors)};function Kg(o,d,m){return ps(async()=>{await t.Gd(Number(o),Number(d),Number(m))})}function Xg(){return typeof wasmOffsetConverter<"u"}function Yg(o,d,m,h){var $=ue();try{return Xs(o,d,m,h)}catch(I){if(se($),I!==I+0)throw I;le(1,0)}}function Zg(o,d,m){var h=ue();try{return Vs(o,d,m)}catch($){if(se(h),$!==$+0)throw $;le(1,0)}}function Qg(o){var d=ue();try{Ws(o)}catch(m){if(se(d),m!==m+0)throw m;le(1,0)}}function Jg(o,d){var m=ue();try{return Ar(o,d)}catch(h){if(se(m),h!==h+0)throw h;le(1,0)}}function e0(o,d,m){var h=ue();try{qs(o,d,m)}catch($){if(se(h),$!==$+0)throw $;le(1,0)}}function t0(o,d){var m=ue();try{Ys(o,d)}catch(h){if(se(m),h!==h+0)throw h;le(1,0)}}function n0(o,d,m,h,$,I,C){var B=ue();try{return js(o,d,m,h,$,I,C)}catch(L){if(se(B),L!==L+0)throw L;le(1,0)}}function r0(o,d,m,h,$,I){var C=ue();try{Gs(o,d,m,h,$,I)}catch(B){if(se(C),B!==B+0)throw B;le(1,0)}}function i0(o,d,m,h){var $=ue();try{Ks(o,d,m,h)}catch(I){if(se($),I!==I+0)throw I;le(1,0)}}function a0(o,d,m,h,$){var I=ue();try{Fs(o,d,m,h,$)}catch(C){if(se(I),C!==C+0)throw C;le(1,0)}}function s0(o,d,m,h,$,I,C){var B=ue();try{Qs(o,d,m,h,$,I,C)}catch(L){if(se(B),L!==L+0)throw L;le(1,0)}}function o0(o,d,m,h,$,I,C){var B=ue();try{Js(o,d,m,h,$,I,C)}catch(L){if(se(B),L!==L+0)throw L;le(1,0)}}function u0(o,d,m,h,$,I,C,B){var L=ue();try{ro(o,d,m,h,$,I,C,B)}catch(G){if(se(L),G!==G+0)throw G;le(1,0)}}function l0(o,d,m,h,$){var I=ue();try{return Zs(o,d,m,h,$)}catch(C){if(se(I),C!==C+0)throw C;le(1,0)}}function d0(o,d,m){var h=ue();try{return io(o,d,m)}catch($){if(se(h),$!==$+0)throw $;le(1,0)}}function c0(o,d,m,h,$,I,C,B){var L=ue();try{ao(o,d,m,h,$,I,C,B)}catch(G){if(se(L),G!==G+0)throw G;le(1,0)}}function p0(o,d,m,h,$,I,C,B,L,G,ae,ce){var ge=ue();try{eo(o,d,m,h,$,I,C,B,L,G,ae,ce)}catch(_e){if(se(ge),_e!==_e+0)throw _e;le(1,0)}}function f0(o,d,m){var h=ue();try{return so(o,d,m)}catch($){if(se(h),$!==$+0)throw $;return le(1,0),0n}}function h0(o,d,m,h,$,I,C,B,L){var G=ue();try{Hs(o,d,m,h,$,I,C,B,L)}catch(ae){if(se(G),ae!==ae+0)throw ae;le(1,0)}}function m0(o){var d=ue();try{return oo(o)}catch(m){if(se(d),m!==m+0)throw m;le(1,0)}}function g0(o,d){var m=ue();try{return ko(o,d)}catch(h){if(se(m),h!==h+0)throw h;return le(1,0),0n}}function y0(o,d,m,h){var $=ue();try{return uo(o,d,m,h)}catch(I){if(se($),I!==I+0)throw I;le(1,0)}}function _0(o){var d=ue();try{return lo(o)}catch(m){if(se(d),m!==m+0)throw m;return le(1,0),0n}}function b0(o,d,m,h){var $=ue();try{return go(o,d,m,h)}catch(I){if(se($),I!==I+0)throw I;le(1,0)}}function w0(o,d,m,h,$){var I=ue();try{return yo(o,d,m,h,$)}catch(C){if(se(I),C!==C+0)throw C;le(1,0)}}function $0(o,d,m,h,$,I){var C=ue();try{return _o(o,d,m,h,$,I)}catch(B){if(se(C),B!==B+0)throw B;le(1,0)}}function x0(o,d,m,h,$,I){var C=ue();try{return to(o,d,m,h,$,I)}catch(B){if(se(C),B!==B+0)throw B;le(1,0)}}function v0(o,d,m,h,$,I){var C=ue();try{return bo(o,d,m,h,$,I)}catch(B){if(se(C),B!==B+0)throw B;le(1,0)}}function k0(o,d,m,h,$,I,C,B){var L=ue();try{return no(o,d,m,h,$,I,C,B)}catch(G){if(se(L),G!==G+0)throw G;le(1,0)}}function S0(o,d,m,h,$){var I=ue();try{return wo(o,d,m,h,$)}catch(C){if(se(I),C!==C+0)throw C;return le(1,0),0n}}function T0(o,d,m,h){var $=ue();try{return $o(o,d,m,h)}catch(I){if(se($),I!==I+0)throw I;le(1,0)}}function I0(o,d,m,h){var $=ue();try{return xo(o,d,m,h)}catch(I){if(se($),I!==I+0)throw I;le(1,0)}}function E0(o,d,m,h,$,I,C,B,L,G,ae,ce){var ge=ue();try{return vo(o,d,m,h,$,I,C,B,L,G,ae,ce)}catch(_e){if(se(ge),_e!==_e+0)throw _e;le(1,0)}}function A0(o,d,m,h,$,I,C,B,L,G,ae){var ce=ue();try{ho(o,d,m,h,$,I,C,B,L,G,ae)}catch(ge){if(se(ce),ge!==ge+0)throw ge;le(1,0)}}function C0(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e,ft,zr){var R0=ue();try{mo(o,d,m,h,$,I,C,B,L,G,ae,ce,ge,_e,ft,zr)}catch(Or){if(se(R0),Or!==Or+0)throw Or;le(1,0)}}function z0(o,d,m){var h=ue();try{return co(o,d,m)}catch($){if(se(h),$!==$+0)throw $;le(1,0)}}function O0(o,d,m){var h=ue();try{return po(o,d,m)}catch($){if(se(h),$!==$+0)throw $;le(1,0)}}function M0(o,d,m,h){var $=ue();try{fo(o,d,m,h)}catch(I){if(se($),I!==I+0)throw I;le(1,0)}}function Nn(){if(0<Re)vt=Nn;else if(i)w?.(t),V();else{for(var o=ve;0<o.length;)o.shift()(t);0<Re?vt=Nn:(t.calledRun=!0,A||(V(),w?.(t)))}}return i||(nt=await xe(),Nn()),t.PTR_SIZE=4,Q?t:new Promise((o,d)=>{w=o,k=d})}var Kc,Go,vy=U(()=>{"use strict";Kc=Wo,Go=globalThis.self?.name?.startsWith("em-pthread"),Go&&Wo()}),Hr,Wi,Fo,Be,Xc,Un,Vo,Ho,jr,jo,Kr,Yc,Xr,Zc,oa=U(()=>{"use strict";sa(),Hr=typeof location>"u"?void 0:location.origin,Wi=import.meta.url>"file:"&&import.meta.url<"file;",Fo=()=>{if(Wi){let e=URL;return new URL(new e("ort.bundle.min.mjs",import.meta.url).href,Hr).href}return import.meta.url},Be=Fo(),Xc=()=>{if(Be&&!Be.startsWith("blob:"))return Be.substring(0,Be.lastIndexOf("/")+1)},Un=(e,t)=>{try{let n=t??Be;return(n?new URL(e,n):new URL(e)).origin===Hr}catch{return!1}},Vo=(e,t)=>{let n=t??Be;try{return(n?new URL(e,n):new URL(e)).href}catch{return}},Ho=(e,t)=>`${t??"./"}${e}`,jr=async e=>{let t=await(await fetch(e,{credentials:"same-origin"})).blob();return URL.createObjectURL(t)},jo=async e=>(await import(e)).default,Kr=(xy(),wn(Vc)).default,Yc=async()=>{if(!Be)throw new Error("Failed to load proxy worker: cannot determine the script source URL.");if(Un(Be))return[void 0,Kr()];let e=await jr(Be);return[e,Kr(e)]},Xr=(vy(),wn(jc)).default,Zc=async(e,t,n,r)=>{let i=Xr&&!(e||t);if(i)if(Be)i=Un(Be)||r&&!n;else if(r&&!n)i=!0;else throw new Error("cannot determine the script source URL.");if(i)return[void 0,Xr];{let a="ort-wasm-simd-threaded.jsep.mjs",s=e??Vo(a,t),u=n&&s&&!Un(s,t),l=u?await jr(s):s??Ho(a,t);return[u?l:void 0,await jo(l)]}}}),Yr,Pn,sn,Zr,Ko,Xo,Yo,ua,ye,qt=U(()=>{"use strict";oa(),Pn=!1,sn=!1,Zr=!1,Ko=()=>{if(typeof SharedArrayBuffer>"u")return!1;try{return typeof MessageChannel<"u"&&new MessageChannel().port1.postMessage(new SharedArrayBuffer(1)),WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,5,4,1,3,1,1,10,11,1,9,0,65,0,254,16,2,0,26,11]))}catch{return!1}},Xo=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,30,1,28,0,65,0,253,15,253,12,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,253,186,1,26,11]))}catch{return!1}},Yo=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,19,1,17,0,65,1,253,15,65,2,253,15,65,3,253,15,253,147,2,11]))}catch{return!1}},ua=async e=>{if(Pn)return Promise.resolve();if(sn)throw new Error("multiple calls to 'initializeWebAssembly()' detected.");if(Zr)throw new Error("previous call to 'initializeWebAssembly()' failed.");sn=!0;let t=e.initTimeout,n=e.numThreads;if(e.simd!==!1){if(e.simd==="relaxed"){if(!Yo())throw new Error("Relaxed WebAssembly SIMD is not supported in the current environment.")}else if(!Xo())throw new Error("WebAssembly SIMD is not supported in the current environment.")}let r=Ko();n>1&&!r&&(typeof self<"u"&&!self.crossOriginIsolated&&console.warn("env.wasm.numThreads is set to "+n+", but this will not work unless you enable crossOriginIsolated mode. See https://web.dev/cross-origin-isolation-guide/ for more info."),console.warn("WebAssembly multi-threading is not supported in the current environment. Falling back to single-threading."),e.numThreads=n=1);let i=e.wasmPaths,a=typeof i=="string"?i:void 0,s=i?.mjs,u=s?.href??s,l=i?.wasm,c=l?.href??l,f=e.wasmBinary,[p,g]=await Zc(u,a,n>1,!!f||!!c),_=!1,y=[];if(t>0&&y.push(new Promise(w=>{setTimeout(()=>{_=!0,w()},t)})),y.push(new Promise((w,k)=>{let x={numThreads:n};if(f)x.wasmBinary=f,x.locateFile=b=>b;else if(c||a)x.locateFile=b=>c??a+b;else if(u&&u.indexOf("blob:")!==0)x.locateFile=b=>new URL(b,u).href;else if(p){let b=Xc();b&&(x.locateFile=T=>b+T)}g(x).then(b=>{sn=!1,Pn=!0,Yr=b,w(),p&&URL.revokeObjectURL(p)},b=>{sn=!1,Zr=!0,k(b)})})),await Promise.race(y),_)throw new Error(`WebAssembly backend initializing failed due to timeout: ${t}ms`)},ye=()=>{if(Pn&&Yr)return Yr;throw new Error("WebAssembly is not initialized yet.")}}),Ke,er,he,la=U(()=>{"use strict";qt(),Ke=(e,t)=>{let n=ye(),r=n.lengthBytesUTF8(e)+1,i=n._malloc(r);return n.stringToUTF8(e,i,r),t.push(i),i},er=(e,t,n,r)=>{if(typeof e=="object"&&e!==null){if(n.has(e))throw new Error("Circular reference in options");n.add(e)}Object.entries(e).forEach(([i,a])=>{let s=t?t+i:i;if(typeof a=="object")er(a,s+".",n,r);else if(typeof a=="string"||typeof a=="number")r(s,a.toString());else if(typeof a=="boolean")r(s,a?"1":"0");else throw new Error(`Can't handle extra config type: ${typeof a}`)})},he=e=>{let t=ye(),n=t.stackSave();try{let r=t.PTR_SIZE,i=t.stackAlloc(2*r);t._OrtGetLastError(i,i+r);let a=Number(t.getValue(i,r===4?"i32":"i64")),s=t.getValue(i+r,"*"),u=s?t.UTF8ToString(s):"";throw new Error(`${e} ERROR_CODE: ${a}, ERROR_MESSAGE: ${u}`)}finally{t.stackRestore(n)}}}),Qc,ky=U(()=>{"use strict";qt(),la(),Qc=e=>{let t=ye(),n=0,r=[],i=e||{};try{if(e?.logSeverityLevel===void 0)i.logSeverityLevel=2;else if(typeof e.logSeverityLevel!="number"||!Number.isInteger(e.logSeverityLevel)||e.logSeverityLevel<0||e.logSeverityLevel>4)throw new Error(`log severity level is not valid: ${e.logSeverityLevel}`);if(e?.logVerbosityLevel===void 0)i.logVerbosityLevel=0;else if(typeof e.logVerbosityLevel!="number"||!Number.isInteger(e.logVerbosityLevel))throw new Error(`log verbosity level is not valid: ${e.logVerbosityLevel}`);e?.terminate===void 0&&(i.terminate=!1);let a=0;return e?.tag!==void 0&&(a=Ke(e.tag,r)),n=t._OrtCreateRunOptions(i.logSeverityLevel,i.logVerbosityLevel,!!i.terminate,a),n===0&&he("Can't create run options."),e?.extra!==void 0&&er(e.extra,"",new WeakSet,(s,u)=>{let l=Ke(s,r),c=Ke(u,r);t._OrtAddRunConfigEntry(n,l,c)!==0&&he(`Can't set a run config entry: ${s} - ${u}.`)}),[n,r]}catch(a){throw n!==0&&t._OrtReleaseRunOptions(n),r.forEach(s=>t._free(s)),a}}}),Zo,Qo,Jo,Et,eu,Jc,Sy=U(()=>{"use strict";qt(),la(),Zo=e=>{switch(e){case"disabled":return 0;case"basic":return 1;case"extended":return 2;case"layout":return 3;case"all":return 99;default:throw new Error(`unsupported graph optimization level: ${e}`)}},Qo=e=>{switch(e){case"sequential":return 0;case"parallel":return 1;default:throw new Error(`unsupported execution mode: ${e}`)}},Jo=e=>{e.extra||(e.extra={}),e.extra.session||(e.extra.session={});let t=e.extra.session;t.use_ort_model_bytes_directly||(t.use_ort_model_bytes_directly="1"),e.executionProviders&&e.executionProviders.some(n=>(typeof n=="string"?n:n.name)==="webgpu")&&(e.enableMemPattern=!1)},Et=(e,t,n,r)=>{let i=Ke(t,r),a=Ke(n,r);ye()._OrtAddSessionConfigEntry(e,i,a)!==0&&he(`Can't set a session config entry: ${t} - ${n}.`)},eu=async(e,t,n)=>{let r=t.executionProviders;for(let i of r){let a=typeof i=="string"?i:i.name,s=[];switch(a){case"webnn":if(a="WEBNN",Et(e,"session.disable_quant_qdq","1",n),Et(e,"session.disable_qdq_constant_folding","1",n),typeof i!="string"){let p=i?.deviceType;p&&Et(e,"deviceType",p,n)}break;case"webgpu":if(a="JS",typeof i!="string"){let p=i;if(p?.preferredLayout){if(p.preferredLayout!=="NCHW"&&p.preferredLayout!=="NHWC")throw new Error(`preferredLayout must be either 'NCHW' or 'NHWC': ${p.preferredLayout}`);Et(e,"preferredLayout",p.preferredLayout,n)}}break;case"wasm":case"cpu":continue;default:throw new Error(`not supported execution provider: ${a}`)}let u=Ke(a,n),l=s.length,c=0,f=0;if(l>0){c=ye()._malloc(l*ye().PTR_SIZE),n.push(c),f=ye()._malloc(l*ye().PTR_SIZE),n.push(f);for(let p=0;p<l;p++)ye().setValue(c+p*ye().PTR_SIZE,s[p][0],"*"),ye().setValue(f+p*ye().PTR_SIZE,s[p][1],"*")}await ye()._OrtAppendExecutionProvider(e,u,c,f,l)!==0&&he(`Can't append execution provider: ${a}.`)}},Jc=async e=>{let t=ye(),n=0,r=[],i=e||{};Jo(i);try{let a=Zo(i.graphOptimizationLevel??"all"),s=Qo(i.executionMode??"sequential"),u=typeof i.logId=="string"?Ke(i.logId,r):0,l=i.logSeverityLevel??2;if(!Number.isInteger(l)||l<0||l>4)throw new Error(`log severity level is not valid: ${l}`);let c=i.logVerbosityLevel??0;if(!Number.isInteger(c)||c<0||c>4)throw new Error(`log verbosity level is not valid: ${c}`);let f=typeof i.optimizedModelFilePath=="string"?Ke(i.optimizedModelFilePath,r):0;if(n=t._OrtCreateSessionOptions(a,!!i.enableCpuMemArena,!!i.enableMemPattern,s,!!i.enableProfiling,0,u,l,c,f),n===0&&he("Can't create session options."),i.executionProviders&&await eu(n,i,r),i.enableGraphCapture!==void 0){if(typeof i.enableGraphCapture!="boolean")throw new Error(`enableGraphCapture must be a boolean value: ${i.enableGraphCapture}`);Et(n,"enableGraphCapture",i.enableGraphCapture.toString(),r)}if(i.freeDimensionOverrides)for(let[p,g]of Object.entries(i.freeDimensionOverrides)){if(typeof p!="string")throw new Error(`free dimension override name must be a string: ${p}`);if(typeof g!="number"||!Number.isInteger(g)||g<0)throw new Error(`free dimension override value must be a non-negative integer: ${g}`);let _=Ke(p,r);t._OrtAddFreeDimensionOverride(n,_,g)!==0&&he(`Can't set a free dimension override: ${p} - ${g}.`)}return i.extra!==void 0&&er(i.extra,"",new WeakSet,(p,g)=>{Et(n,p,g,r)}),[n,r]}catch(a){throw n!==0&&t._OrtReleaseSessionOptions(n)!==0&&he("Can't release session options."),r.forEach(s=>t._free(s)),a}}}),Rt,st,Bt,or,tr,da,ca,Gi,J=U(()=>{"use strict";Rt=e=>{switch(e){case"int8":return 3;case"uint8":return 2;case"bool":return 9;case"int16":return 5;case"uint16":return 4;case"int32":return 6;case"uint32":return 12;case"float16":return 10;case"float32":return 1;case"float64":return 11;case"string":return 8;case"int64":return 7;case"uint64":return 13;case"int4":return 22;case"uint4":return 21;default:throw new Error(`unsupported data type: ${e}`)}},st=e=>{switch(e){case 3:return"int8";case 2:return"uint8";case 9:return"bool";case 5:return"int16";case 4:return"uint16";case 6:return"int32";case 12:return"uint32";case 10:return"float16";case 1:return"float32";case 11:return"float64";case 8:return"string";case 7:return"int64";case 13:return"uint64";case 22:return"int4";case 21:return"uint4";default:throw new Error(`unsupported data type: ${e}`)}},Bt=(e,t)=>{let n=[-1,4,1,1,2,2,4,8,-1,1,2,8,4,8,-1,-1,-1,-1,-1,-1,-1,.5,.5][e],r=typeof t=="number"?t:t.reduce((i,a)=>i*a,1);return n>0?Math.ceil(r*n):void 0},or=e=>{switch(e){case"float16":return typeof Float16Array<"u"?Float16Array:Uint16Array;case"float32":return Float32Array;case"uint8":return Uint8Array;case"int8":return Int8Array;case"uint16":return Uint16Array;case"int16":return Int16Array;case"int32":return Int32Array;case"bool":return Uint8Array;case"float64":return Float64Array;case"uint32":return Uint32Array;case"int64":return BigInt64Array;case"uint64":return BigUint64Array;default:throw new Error(`unsupported type: ${e}`)}},tr=e=>{switch(e){case"verbose":return 0;case"info":return 1;case"warning":return 2;case"error":return 3;case"fatal":return 4;default:throw new Error(`unsupported logging level: ${e}`)}},da=e=>e==="float32"||e==="float16"||e==="int32"||e==="int64"||e==="uint32"||e==="uint8"||e==="bool"||e==="uint4"||e==="int4",ca=e=>e==="float32"||e==="float16"||e==="int32"||e==="int64"||e==="uint32"||e==="uint64"||e==="int8"||e==="uint8"||e==="bool"||e==="uint4"||e==="int4",Gi=e=>{switch(e){case"none":return 0;case"cpu":return 1;case"cpu-pinned":return 2;case"texture":return 3;case"gpu-buffer":return 4;case"ml-tensor":return 5;default:throw new Error(`unsupported data location: ${e}`)}}}),pa,ep=U(()=>{"use strict";sa(),pa=async e=>{if(typeof e=="string"){let t=await fetch(e);if(!t.ok)throw new Error(`failed to load external data file: ${e}`);let n=t.headers.get("Content-Length"),r=n?parseInt(n,10):0;if(r<1073741824)return new Uint8Array(await t.arrayBuffer());{if(!t.body)throw new Error(`failed to load external data file: ${e}, no response body.`);let i=t.body.getReader(),a;try{a=new ArrayBuffer(r)}catch(u){if(u instanceof RangeError){let l=Math.ceil(r/65536);a=new WebAssembly.Memory({initial:l,maximum:l}).buffer}else throw u}let s=0;for(;;){let{done:u,value:l}=await i.read();if(u)break;let c=l.byteLength;new Uint8Array(a,s,c).set(l),s+=c}return new Uint8Array(a,0,r)}}else return e instanceof Blob?new Uint8Array(await e.arrayBuffer()):e instanceof Uint8Array?e:new Uint8Array(e)}}),tu,nu,ru,iu,fa,au,de,ot=U(()=>{"use strict";J(),tu=["V","I","W","E","F"],nu=(e,t)=>{console.log(`[${tu[e]},${new Date().toISOString()}]${t}`)},fa=(e,t)=>{ru=e,iu=t},au=(e,t)=>{let n=tr(e),r=tr(ru);n>=r&&nu(n,typeof t=="function"?t():t)},de=(...e)=>{iu&&au(...e)}}),su,Xt,M,nr,tp,np,rp,ne=U(()=>{"use strict";su=class{static calcMatMulShape(e,t){return e[1]!==t[0]?void 0:[e[0],t[1]]}},Xt=class{static calcShape(e,t,n=!1){let r=e.length,i=t.length;if(r===0)return t;if(i===0)return e;let a=Math.max(e.length,t.length),s=new Array(a);if(n){if(r<2||i<2)return;let u=su.calcMatMulShape([e[r-2],e[r-1]],[t[i-2],t[i-1]]);if(u===void 0)return;[s[a-2],s[a-1]]=u}for(let u=n?3:1;u<=a;u++){let l=r-u<0?1:e[r-u],c=i-u<0?1:t[i-u];if(l!==c&&l>1&&c>1)return;let f=Math.max(l,c);if(l&&c)s[a-u]=Math.max(l,c);else{if(f>1)return;s[a-u]=0}}return s}static isValidBroadcast(e,t){let n=e.length,r=t.length;if(n>r)return!1;for(let i=1;i<=n;i++)if(e[n-i]!==1&&e[n-i]!==t[r-i])return!1;return!0}},M=class Zn{static size(t){return Zn.getSizeFromDimensionRange(t,0,t.length)}static convertShape(t,n=4){let r=t.length;if(r===0)return[];let i=new Array(r),a=r-1;for(;a>=0;){if(t[a]%n===0){i[a]=t[a]/n;break}if(n%t[a]!==0)throw new Error("cannot convert shape");i[a]=1,n/=t[a],a--}for(a--;a>=0;a--)i[a]=t[a];return i}static sizeFromDimension(t,n){if(n<0||n>t.length)throw new Error(`invalid dimension of ${n} for sizeFromDimension as Tensor has ${t.length} dimensions.`);return Zn.getSizeFromDimensionRange(t,n,t.length)}static sizeToDimension(t,n){if(n<0||n>t.length)throw new Error(`invalid dimension of ${n} for sizeToDimension as Tensor has ${t.length} dimensions.`);return Zn.getSizeFromDimensionRange(t,0,n)}static getSizeFromDimensionRange(t,n,r){let i=1;for(let a=n;a<r;a++){if(t[a]<0)throw new Error("cannot get valid size from specified dimension range. Most likely the range contains negative values in them.");i*=Number(t[a])}return i}static computeStrides(t){let n=t.length;if(n===0)return[];if(n===1)return[1];let r=new Array(n);r[n-1]=1,r[n-2]=t[n-1];for(let i=n-3;i>=0;--i)r[i]=r[i+1]*t[i+1];return r}static normalizeAxis(t,n){if(t<-n&&t>=n)throw new Error("unsupported axis for this operation.");return t<0?t+n:t}static normalizeAxes(t,n){return t.map(r=>this.normalizeAxis(r,n??t.length))}static sortBasedOnPerm(t,n){return n?n.map(r=>t[r]):t.slice().reverse()}static padShape(t,n){let r=t.length;return t.map((i,a)=>i+n[a]+n[a+r])}static areEqual(t,n){return t.length!==n.length?!1:t.every((r,i)=>r===n[i])}},nr=class _t{static adjustPoolAttributes(t,n,r,i,a,s){if(!t&&r.length!==n.length-2)throw new Error("length of specified kernel shapes should be 2 less than length of input dimensions");if(t)for(let u=0;u<n.length-2;u++)u>=r.length?r.push(n[u+2]):r[u]=n[u+2];for(let u=0;u<r.length;u++)if(u<i.length){if(i[u]<0)throw new Error("strides should be greater than or equal to 1")}else i.push(1);for(let u=0;u<r.length;u++)if(u<a.length){if(a[u]<0)throw new Error("dilations should be greater than or equal to 1")}else a.push(1);for(let u=0;u<r.length*2;u++)if(u<s.length){if(s[u]<0)throw new Error("pad should be greater than or equal to 1")}else s.push(0);for(let u=0;u<r.length;u++){if(r[u]<=0)throw new Error("kernel shapes need to be greater than 0");if(s[u]>=r[u]||s[u+r.length]>=r[u])throw new Error("pads should be smaller than kernel")}}static adjustPadsBasedOnAutoPad(t,n,r,i,a,s,u){if(u){if(a.length!==2*(t.length-2))throw new Error("length of pads should be twice the length of data dimensions");if(n.length!==t.length-2)throw new Error("length of strides should be the length of data dimensions");if(i.length!==t.length-2)throw new Error("length of kernel shapes should be the length of data dimensions");for(let l=0;l<t.length-2;l++)_t.adjustPadAndReturnShape(t[l+(s?1:2)],n[l],r[l],i[l],a,l,l+t.length-2,u)}}static computePoolOutputShape(t,n,r,i,a,s,u,l=0){if(n.length<=0)throw new Error("input shape must be of size greater than 0");let c=[n[0],n[1]];return _t.computeShapeHelper(t,n,c,r,i,a,s,u,l),c}static computeConvOutputShape(t,n,r,i,a,s,u){if(t.length<=0||n.length<=0)throw new Error("invalid input tensor dims or invalid filter tensor dims");let l=[t[0],n[0]];return _t.computeShapeHelper(!1,t,l,r,i,a,s,u),l}static computeShapeHelper(t,n,r,i,a,s,u,l,c=0){if(t)for(let f=0;f<n.length-2;f++)r.push(1);else for(let f=0;f<n.length-2;f++)r.push(_t.adjustPadAndReturnShape(n[f+2],i[f],a[f],s[f],u,f,f+n.length-2,l,c))}static computeOutputSize(t,n,r,i,a){let s=Math.floor(t/n)+1;return a===1&&(s=Math.ceil(t/n)+1,(s-1)*n>=r+i&&(s-=1)),s}static adjustPadAndReturnShape(t,n,r,i,a,s,u,l,c=0){let f=r*(i-1)+1;if(l&&l!=="NOTSET")switch(l){case"VALID":return a[s]=0,a[u]=0,_t.computeOutputSize(t-f,n,t,0,c);case"SAME_LOWER":case"SAME_UPPER":if(r!==1)throw new Error("Dilation not supported for SAME_UPPER or SAME_LOWER");{let p=(Math.floor((t+n-1)/n)-1)*n+i-t;return a[s]=Math.floor(l==="SAME_LOWER"?(p+1)/2:p/2),a[u]=p-a[s],_t.computeOutputSize(t+a[s]+a[u]-f,n,t,a[s],c)}default:throw new Error("Unsupported AutoPad type")}else return _t.computeOutputSize(t+a[s]+a[u]-f,n,t,a[s],c)}},tp=class{static getShapeOfGemmResult(e,t,n,r,i){if(e.length!==2||n.length!==2)throw new Error("shape need to be of size 2");let a,s,u;t?(a=e[1],s=e[0]):(a=e[0],s=e[1]);let l=-1;if(r?(u=n[0],l=1):(u=n[1],l=0),n[l]!==s)throw new Error("dimension mismatch");if(a<=0||u<=0||s<=0)throw new Error("invalid shape specified");if(i&&!Xt.isValidBroadcast(i,[a,u]))throw new Error("gemm: invalid bias shape for broadcast");return[a,u,s]}},np=-34028234663852886e22,rp=34028234663852886e22}),ha,ip=U(()=>{"use strict";J(),ha=(e,t)=>new(or(t))(e)}),Qr,ou,Jr,uu,ei,lu,ti,ni,ri,du,ap,Ty=U(()=>{"use strict";J(),ot(),Qr=new Map([["float32",32],["float16",16],["int32",32],["uint32",32],["int64",64],["uint64",64],["int8",8],["uint8",8],["int4",4],["uint4",4]]),ou=(e,t)=>{if(t==="int32")return e;let n=Qr.get(t);if(!n)throw new Error(`WebNN backend does not support data type: ${t}`);let r=n/8;if(e.byteLength%r!==0)throw new Error(`Invalid Uint8Array length - must be a multiple of ${r}.`);let i=e.byteLength/r,a=new(or(t))(e.buffer,e.byteOffset,i);switch(t){case"int64":case"uint64":{let s=new Int32Array(i);for(let u=0;u<i;u++){let l=a[u];if(l>2147483647n||l<-2147483648n)throw new Error("Can not convert int64 data to int32 - value out of range.");s[u]=Number(l)}return new Uint8Array(s.buffer)}case"int8":case"uint8":case"uint32":{if(t==="uint32"&&a.some(u=>u>2147483647))throw new Error("Can not convert uint32 data to int32 - value out of range.");let s=Int32Array.from(a,Number);return new Uint8Array(s.buffer)}default:throw new Error(`Unsupported data conversion from ${t} to 'int32'`)}},Jr=(e,t)=>{if(t==="int32")return e;if(e.byteLength%4!==0)throw new Error("Invalid Uint8Array length - must be a multiple of 4 (int32).");let n=e.byteLength/4,r=new Int32Array(e.buffer,e.byteOffset,n);switch(t){case"int64":{let i=BigInt64Array.from(r,BigInt);return new Uint8Array(i.buffer)}case"uint64":{if(r.some(a=>a<0))throw new Error("Can not convert int32 data to uin64 - negative value found.");let i=BigUint64Array.from(r,BigInt);return new Uint8Array(i.buffer)}case"int8":{if(r.some(a=>a<-128||a>127))throw new Error("Can not convert int32 data to int8 - value out of range.");let i=Int8Array.from(r,Number);return new Uint8Array(i.buffer)}case"uint8":{if(r.some(i=>i<0||i>255))throw new Error("Can not convert int32 data to uint8 - value out of range.");return Uint8Array.from(r,Number)}case"uint32":{if(r.some(a=>a<0))throw new Error("Can not convert int32 data to uint32 - negative value found.");let i=Uint32Array.from(r,Number);return new Uint8Array(i.buffer)}default:throw new Error(`Unsupported data conversion from 'int32' to ${t}`)}},uu=1,ei=()=>uu++,lu=new Map([["int8","int32"],["uint8","int32"],["uint32","int32"],["int64","int32"]]),ti=(e,t)=>{let n=Qr.get(e);if(!n)throw new Error(`WebNN backend does not support data type: ${e}`);return t.length>0?Math.ceil(t.reduce((r,i)=>r*i)*n/8):0},ni=class{constructor(e){this.isDataConverted=!1;let{sessionId:t,context:n,tensor:r,dataType:i,shape:a,fallbackDataType:s}=e;this.sessionId=t,this.mlContext=n,this.mlTensor=r,this.dataType=i,this.tensorShape=a,this.fallbackDataType=s}get tensor(){return this.mlTensor}get type(){return this.dataType}get fallbackType(){return this.fallbackDataType}get shape(){return this.tensorShape}get byteLength(){return ti(this.dataType,this.tensorShape)}destroy(){de("verbose",()=>"[WebNN] TensorWrapper.destroy"),this.mlTensor.destroy()}write(e){this.mlContext.writeTensor(this.mlTensor,e)}async read(e){if(this.fallbackDataType){let t=await this.mlContext.readTensor(this.mlTensor),n=Jr(new Uint8Array(t),this.dataType);if(e){(e instanceof ArrayBuffer?new Uint8Array(e):new Uint8Array(e.buffer,e.byteOffset,e.byteLength)).set(n);return}else return new Uint8Array(n).buffer}else return e?this.mlContext.readTensor(this.mlTensor,e):this.mlContext.readTensor(this.mlTensor)}canReuseTensor(e,t,n){return this.mlContext===e&&this.dataType===t&&this.tensorShape.length===n.length&&this.tensorShape.every((r,i)=>r===n[i])}setIsDataConverted(e){this.isDataConverted=e}},ri=class{constructor(e,t){this.tensorManager=e,this.wrapper=t}get tensorWrapper(){return this.wrapper}releaseTensor(){this.tensorWrapper&&(this.tensorManager.releaseTensor(this.tensorWrapper),this.wrapper=void 0)}async ensureTensor(e,t,n,r){let i=this.tensorManager.getMLContext(e),a=this.tensorManager.getMLOpSupportLimits(e),s;if(!a?.input.dataTypes.includes(t)){if(s=lu.get(t),!s||!a?.input.dataTypes.includes(s))throw new Error(`WebNN backend does not support data type: ${t}`);de("verbose",()=>`[WebNN] TensorIdTracker.ensureTensor: fallback dataType from ${t} to ${s}`)}if(this.wrapper){if(this.wrapper.canReuseTensor(i,t,n))return this.wrapper.tensor;if(r){if(this.wrapper.byteLength!==ti(t,n))throw new Error("Unable to copy data to tensor with different size.");this.activeUpload=new Uint8Array(await this.wrapper.read())}this.tensorManager.releaseTensor(this.wrapper)}let u=typeof MLTensorUsage>"u"?void 0:MLTensorUsage.READ|MLTensorUsage.WRITE;return this.wrapper=await this.tensorManager.getCachedTensor(e,t,n,u,!0,!0,s),r&&this.activeUpload&&(this.wrapper.write(this.activeUpload),this.activeUpload=void 0),this.wrapper.tensor}upload(e){let t=e;if(this.wrapper){if(this.wrapper.fallbackType)if(this.wrapper.fallbackType==="int32")t=ou(e,this.wrapper.type),this.wrapper.setIsDataConverted(!0);else throw new Error(`Unsupported fallback data type: ${this.wrapper.fallbackType}`);if(e.byteLength===this.wrapper.byteLength){this.wrapper.write(t);return}else de("verbose",()=>"Data size does not match tensor size. Releasing tensor."),this.releaseTensor()}this.activeUpload?this.activeUpload.set(t):this.activeUpload=new Uint8Array(t)}async download(e){if(this.activeUpload){let t=this.wrapper?.isDataConverted?Jr(this.activeUpload,this.wrapper?.type):this.activeUpload;if(e){e instanceof ArrayBuffer?new Uint8Array(e).set(t):new Uint8Array(e.buffer,e.byteOffset,e.byteLength).set(t);return}else return t.buffer}if(!this.wrapper)throw new Error("Tensor has not been created.");return e?this.wrapper.read(e):this.wrapper.read()}},du=class{constructor(e){this.backend=e,this.tensorTrackersById=new Map,this.freeTensors=[],this.externalTensors=new Set}getMLContext(e){let t=this.backend.getMLContext(e);if(!t)throw new Error("MLContext not found for session.");return t}getMLOpSupportLimits(e){return this.backend.getMLOpSupportLimits(e)}reserveTensorId(){let e=ei();return this.tensorTrackersById.set(e,new ri(this)),e}releaseTensorId(e){let t=this.tensorTrackersById.get(e);t&&(this.tensorTrackersById.delete(e),t.tensorWrapper&&this.releaseTensor(t.tensorWrapper))}async ensureTensor(e,t,n,r,i){de("verbose",()=>`[WebNN] TensorManager.ensureTensor {tensorId: ${t}, dataType: ${n}, shape: ${r}, copyOld: ${i}}`);let a=this.tensorTrackersById.get(t);if(!a)throw new Error("Tensor not found.");return a.ensureTensor(e,n,r,i)}upload(e,t){let n=this.tensorTrackersById.get(e);if(!n)throw new Error("Tensor not found.");n.upload(t)}async download(e,t){de("verbose",()=>`[WebNN] TensorManager.download {tensorId: ${e}, dstBuffer: ${t?.byteLength}}`);let n=this.tensorTrackersById.get(e);if(!n)throw new Error("Tensor not found.");return n.download(t)}releaseTensorsForSession(e){for(let t of this.freeTensors)t.sessionId===e&&t.destroy();this.freeTensors=this.freeTensors.filter(t=>t.sessionId!==e)}registerTensor(e,t,n,r){let i=this.getMLContext(e),a=ei(),s=new ni({sessionId:e,context:i,tensor:t,dataType:n,shape:r});return this.tensorTrackersById.set(a,new ri(this,s)),this.externalTensors.add(s),a}async getCachedTensor(e,t,n,r,i,a,s){let u=this.getMLContext(e);for(let[c,f]of this.freeTensors.entries())if(f.canReuseTensor(u,t,n)){de("verbose",()=>`[WebNN] Reusing tensor {dataType: ${t}, ${s?`fallbackDataType: ${s},`:""} shape: ${n}`);let p=this.freeTensors.splice(c,1)[0];return p.sessionId=e,p}de("verbose",()=>`[WebNN] MLContext.createTensor {dataType: ${t}, ${s?`fallbackDataType: ${s},`:""} shape: ${n}}`);let l=await u.createTensor({dataType:s??t,shape:n,dimensions:n,usage:r,writable:i,readable:a});return new ni({sessionId:e,context:u,tensor:l,dataType:t,shape:n,fallbackDataType:s})}releaseTensor(e){this.externalTensors.has(e)&&this.externalTensors.delete(e),this.freeTensors.push(e)}},ap=(...e)=>new du(...e)}),on,cu,sp,Iy=U(()=>{"use strict";J(),qt(),ip(),Ty(),ot(),on=new Map([[1,"float32"],[10,"float16"],[6,"int32"],[12,"uint32"],[7,"int64"],[13,"uint64"],[22,"int4"],[21,"uint4"],[3,"int8"],[2,"uint8"],[9,"uint8"]]),cu=(e,t)=>{if(e===t)return!0;if(e===void 0||t===void 0)return!1;let n=Object.keys(e).sort(),r=Object.keys(t).sort();return n.length===r.length&&n.every((i,a)=>i===r[a]&&e[i]===t[i])},sp=class{constructor(e){this.tensorManager=ap(this),this.mlContextBySessionId=new Map,this.sessionIdsByMLContext=new Map,this.mlContextCache=[],this.sessionGraphInputs=new Map,this.sessionGraphOutputs=new Map,this.temporaryGraphInputs=[],this.temporaryGraphOutputs=[],this.temporarySessionTensorIds=new Map,this.mlOpSupportLimitsBySessionId=new Map,fa(e.logLevel,!!e.debug)}get currentSessionId(){if(this.activeSessionId===void 0)throw new Error("No active session");return this.activeSessionId}onRunStart(e){de("verbose",()=>`[WebNN] onRunStart {sessionId: ${e}}`),this.activeSessionId=e}onRunEnd(e){de("verbose",()=>`[WebNN] onRunEnd {sessionId: ${e}}`);let t=this.temporarySessionTensorIds.get(e);if(t){for(let n of t)de("verbose",()=>`[WebNN] releasing temporary tensor {tensorId: ${n}}`),this.tensorManager.releaseTensorId(n);this.temporarySessionTensorIds.delete(e),this.activeSessionId=void 0}}async createMLContext(e){if(e instanceof GPUDevice){let n=this.mlContextCache.findIndex(r=>r.gpuDevice===e);if(n!==-1)return this.mlContextCache[n].mlContext;{let r=await navigator.ml.createContext(e);return this.mlContextCache.push({gpuDevice:e,mlContext:r}),r}}else if(e===void 0){let n=this.mlContextCache.findIndex(r=>r.options===void 0&&r.gpuDevice===void 0);if(n!==-1)return this.mlContextCache[n].mlContext;{let r=await navigator.ml.createContext();return this.mlContextCache.push({mlContext:r}),r}}let t=this.mlContextCache.findIndex(n=>cu(n.options,e));if(t!==-1)return this.mlContextCache[t].mlContext;{let n=await navigator.ml.createContext(e);return this.mlContextCache.push({options:e,mlContext:n}),n}}registerMLContext(e,t){this.mlContextBySessionId.set(e,t);let n=this.sessionIdsByMLContext.get(t);n||(n=new Set,this.sessionIdsByMLContext.set(t,n)),n.add(e),this.mlOpSupportLimitsBySessionId.has(e)||this.mlOpSupportLimitsBySessionId.set(e,t.opSupportLimits()),this.temporaryGraphInputs.length>0&&(this.sessionGraphInputs.set(e,this.temporaryGraphInputs),this.temporaryGraphInputs=[]),this.temporaryGraphOutputs.length>0&&(this.sessionGraphOutputs.set(e,this.temporaryGraphOutputs),this.temporaryGraphOutputs=[])}onReleaseSession(e){this.sessionGraphInputs.delete(e),this.sessionGraphOutputs.delete(e);let t=this.mlContextBySessionId.get(e);if(!t)return;this.tensorManager.releaseTensorsForSession(e),this.mlContextBySessionId.delete(e),this.mlOpSupportLimitsBySessionId.delete(e);let n=this.sessionIdsByMLContext.get(t);if(n.delete(e),n.size===0){this.sessionIdsByMLContext.delete(t);let r=this.mlContextCache.findIndex(i=>i.mlContext===t);r!==-1&&this.mlContextCache.splice(r,1)}}getMLContext(e){return this.mlContextBySessionId.get(e)}getMLOpSupportLimits(e){return this.mlOpSupportLimitsBySessionId.get(e)}reserveTensorId(){return this.tensorManager.reserveTensorId()}releaseTensorId(e){de("verbose",()=>`[WebNN] releaseTensorId {tensorId: ${e}}`),this.tensorManager.releaseTensorId(e)}async ensureTensor(e,t,n,r,i){let a=on.get(n);if(!a)throw new Error(`Unsupported ONNX data type: ${n}`);return this.tensorManager.ensureTensor(e??this.currentSessionId,t,a,r,i)}async createTemporaryTensor(e,t,n){de("verbose",()=>`[WebNN] createTemporaryTensor {onnxDataType: ${t}, shape: ${n}}`);let r=on.get(t);if(!r)throw new Error(`Unsupported ONNX data type: ${t}`);let i=this.tensorManager.reserveTensorId();await this.tensorManager.ensureTensor(e,i,r,n,!1);let a=this.temporarySessionTensorIds.get(e);return a?a.push(i):this.temporarySessionTensorIds.set(e,[i]),i}uploadTensor(e,t){if(!ye().shouldTransferToMLTensor)throw new Error("Trying to upload to a MLTensor while shouldTransferToMLTensor is false");de("verbose",()=>`[WebNN] uploadTensor {tensorId: ${e}, data: ${t.byteLength}}`),this.tensorManager.upload(e,t)}async downloadTensor(e,t){return this.tensorManager.download(e,t)}createMLTensorDownloader(e,t){return async()=>{let n=await this.tensorManager.download(e);return ha(n,t)}}registerMLTensor(e,t,n,r){let i=on.get(n);if(!i)throw new Error(`Unsupported ONNX data type: ${n}`);let a=this.tensorManager.registerTensor(e,t,i,r);return de("verbose",()=>`[WebNN] registerMLTensor {tensor: ${t}, dataType: ${i}, dimensions: ${r}} -> {tensorId: ${a}}`),a}registerGraphInput(e){this.temporaryGraphInputs.push(e)}registerGraphOutput(e){this.temporaryGraphOutputs.push(e)}isGraphInput(e,t){let n=this.sessionGraphInputs.get(e);return n?n.includes(t):!1}isGraphOutput(e,t){let n=this.sessionGraphOutputs.get(e);return n?n.includes(t):!1}isGraphInputOutputTypeSupported(e,t,n=!0){let r=on.get(Rt(t)),i=this.mlOpSupportLimitsBySessionId.get(e);return typeof r>"u"?!1:n?!!i?.input.dataTypes.includes(r):!!i?.output.dataTypes.includes(r)}flush(){}}}),ma=U(()=>{"use strict"}),ii,Ln,qn,pu,fu,ai,Fi,hu,op,Ey=U(()=>{"use strict";ot(),ma(),ii=new Map([[64,250],[128,200],[256,200],[512,200],[2048,230],[4096,200],[8192,50],[16384,50],[32768,50],[65536,50],[131072,50],[262144,50],[524288,50],[1048576,50],[2097152,30],[4194304,20],[8388608,10],[12582912,10],[16777216,10],[26214400,15],[33554432,22],[44236800,2],[58982400,6],[67108864,6],[134217728,6],[167772160,6]]),Ln=[],qn=e=>Math.ceil(Number(e)/16)*16,pu=e=>{for(let t=0;t<Ln.length;t++){let n=Ln[t];if(e<=n)return n}return Math.ceil(e/16)*16},fu=1,ai=()=>fu++,Fi=async(e,t,n,r)=>{let i=qn(n),a=e.device.createBuffer({size:i,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});try{let s=e.getCommandEncoder();e.endComputePass(),s.copyBufferToBuffer(t,0,a,0,i),e.flush(),await a.mapAsync(GPUMapMode.READ);let u=a.getMappedRange();if(r){let l=r();return l.set(new Uint8Array(u,0,n)),l}else return new Uint8Array(u.slice(0,n))}finally{a.destroy()}},hu=class{constructor(e){this.backend=e,this.storageCache=new Map,this.freeBuffers=new Map,this.freeUniformBuffers=new Map,this.buffersPending=[],this.capturedPendingBuffers=new Map;for(let[t]of ii)Ln.push(t),this.freeBuffers.set(t,[]),this.freeUniformBuffers.set(t,[]);this.sessionCount=0}upload(e,t){let n=t.buffer,r=t.byteOffset,i=t.byteLength,a=qn(i),s=this.storageCache.get(e);if(!s)throw new Error("gpu data for uploading does not exist");if(Number(s.originalSize)!==i)throw new Error(`inconsistent data size. gpu data size=${s.originalSize}, data size=${i}`);if(a===i&&r%4===0)this.backend.device.queue.writeBuffer(s.gpuData.buffer,0,n,r,i);else{let u=new Uint8Array(a);u.set(t),this.backend.device.queue.writeBuffer(s.gpuData.buffer,0,u,0,a)}de("verbose",()=>`[WebGPU] GpuDataManager.upload(id=${e})`)}memcpy(e,t){let n=this.storageCache.get(e);if(!n)throw new Error("source gpu data for memcpy does not exist");let r=this.storageCache.get(t);if(!r)throw new Error("destination gpu data for memcpy does not exist");if(n.originalSize!==r.originalSize)throw new Error("inconsistent source and destination gpu data size");let i=qn(n.originalSize),a=this.backend.getCommandEncoder();this.backend.endComputePass(),a.copyBufferToBuffer(n.gpuData.buffer,0,r.gpuData.buffer,0,i)}registerExternalBuffer(e,t,n){let r;if(n){if(r=n[0],e===n[1])return de("verbose",()=>`[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${r}, buffer is the same, skip.`),r;if(this.backend.capturedCommandList.has(this.backend.currentSessionId))throw new Error(`Registering a different external buffer under graph capture mode is not supported yet.
             Please use the previous external buffer!`)}else r=ai();return this.storageCache.set(r,{gpuData:{id:r,type:0,buffer:e},originalSize:t}),de("verbose",()=>`[WebGPU] GpuDataManager.registerExternalBuffer(size=${t}) => id=${r}, registered.`),r}unregisterExternalBuffer(e){e!==void 0&&(this.storageCache.delete(e),de("verbose",()=>`[WebGPU] GpuDataManager.unregisterExternalBuffer() => id=${e}`))}create(e,t=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST){let n=pu(e),r,i=(t&GPUBufferUsage.STORAGE)===GPUBufferUsage.STORAGE,a=(t&GPUBufferUsage.UNIFORM)===GPUBufferUsage.UNIFORM;if(i||a){let u=(i?this.freeBuffers:this.freeUniformBuffers).get(n);u?u.length>0?r=u.pop():r=this.backend.device.createBuffer({size:n,usage:t}):r=this.backend.device.createBuffer({size:n,usage:t})}else r=this.backend.device.createBuffer({size:n,usage:t});let s={id:ai(),type:0,buffer:r};return this.storageCache.set(s.id,{gpuData:s,originalSize:Number(e)}),de("verbose",()=>`[WebGPU] GpuDataManager.create(size=${e}) => id=${s.id}`),s}get(e){return this.storageCache.get(e)?.gpuData}release(e){let t=typeof e=="bigint"?Number(e):e,n=this.storageCache.get(t);if(!n){if(this.storageCache.size===0)return 0;throw new Error("releasing data does not exist")}return de("verbose",()=>`[WebGPU] GpuDataManager.release(id=${t}), gpuDataId=${n.gpuData.id}`),this.storageCache.delete(t),this.buffersPending.push(n.gpuData.buffer),n.originalSize}async download(e,t){let n=this.storageCache.get(Number(e));if(!n)throw new Error("data does not exist");await Fi(this.backend,n.gpuData.buffer,n.originalSize,t)}refreshPendingBuffers(){if(this.buffersPending.length!==0)if(this.backend.sessionStatus==="default"){for(let e of this.buffersPending){let t=ii.get(e.size);if((e.usage&GPUBufferUsage.STORAGE)===GPUBufferUsage.STORAGE){let n=this.freeBuffers.get(e.size)||[];t===void 0||n.length>=t?e.destroy():n.push(e)}else if((e.usage&GPUBufferUsage.UNIFORM)===GPUBufferUsage.UNIFORM){let n=this.freeUniformBuffers.get(e.size)||[];t===void 0||n.length>=t?e.destroy():n.push(e)}else e.destroy()}this.buffersPending=[]}else{let e=this.capturedPendingBuffers.get(this.backend.currentSessionId);e||(e=[],this.capturedPendingBuffers.set(this.backend.currentSessionId,e));for(let t of this.buffersPending)e.push(t);this.buffersPending=[]}}dispose(){this.freeBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.freeUniformBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.storageCache.forEach(e=>{e.gpuData.buffer.destroy()}),this.capturedPendingBuffers.forEach(e=>{e.forEach(t=>{t.destroy()})}),this.storageCache=new Map,this.freeBuffers=new Map,this.freeUniformBuffers=new Map,this.capturedPendingBuffers=new Map}onCreateSession(){this.sessionCount+=1}onReleaseSession(e){let t=this.capturedPendingBuffers.get(e);t&&(t.forEach(n=>{n.destroy()}),this.capturedPendingBuffers.delete(e)),this.sessionCount-=1,this.sessionCount===0&&(de("warning",()=>"[WebGPU] Clearing webgpu buffer cache"),this.storageCache.forEach(n=>{n.gpuData.buffer.destroy()}),this.storageCache=new Map)}},op=(...e)=>new hu(...e)}),mu,fe,Se=U(()=>{"use strict";mu=class{constructor(e){Object.assign(this,e)}get cacheKey(){return this.key||(this.key=Object.getOwnPropertyNames(this).sort().map(e=>`${this[e]}`).join(";")),this.key}},fe=e=>new mu(e)}),Yt,Wn,Ee,Ie,X,ke,Vi,Kt,bt,j,un,R,F,up,ga,gu,lp,re=U(()=>{"use strict";J(),ne(),Yt=64,Wn=(e,t)=>{if(t===3)throw new Error("vec3 has same alignment as vec4, use vec4 instead");switch(Number(e)){case 10:return t>1?`vec${t}<f16>`:"f16";case 1:return t>1?`vec${t}<f32>`:"f32";case 6:return t>1?`vec${t}<i32>`:"i32";case 12:return t>1?`vec${t}<u32>`:"u32";case 7:if(t>1)throw new Error("currently not supported vecX of uint64 yet");return["vec2<u32>","i32"];case 13:if(t>1)throw new Error("currently not supported vecX of uint64 yet");return["vec2<u32>","u32"];case 9:if(t!==4)throw new Error("bool must be vec4");return["u32","vec4<bool>"];case 22:return"i32";case 21:return"u32";default:throw new Error(`Unknown data type: ${e}`)}},Ee=(e,t=1)=>{let n=Wn(e,t);return typeof n=="string"?n:n[0]},Ie=(e,t=1)=>{let n=Wn(e,t);return typeof n=="string"?n:n[1]},X=(...e)=>{let t=[];return e.forEach(n=>{n.length!==0&&t.push({type:12,data:n},{type:12,data:M.computeStrides(n)})}),t},ke=e=>e%4===0?4:e%2===0?2:1,Vi=(e="f32",t,n="0")=>!t||t===1?`${e}(${n})`:`vec${t}<${e}>(${n})`,Kt=(e,t,n)=>e==="f32"?n:t===1?`f32(${n})`:`vec${t}<f32>(${n})`,bt=(e,t)=>t===4?`(${e}.x + ${e}.y + ${e}.z + ${e}.w)`:t===2?`(${e}.x + ${e}.y)`:t===3?`(${e}.x + ${e}.y + ${e}.z)`:e,j=(e,t,n,r)=>e.startsWith("uniforms.")&&n>4?typeof t=="string"?r==="f16"?`${e}[(${t}) / 8][(${t}) % 8 / 4][(${t}) % 8 % 4]`:`${e}[(${t}) / 4][(${t}) % 4]`:r==="f16"?`${e}[${Math.floor(t/8)}][${Math.floor(t%8/4)}][${t%8%4}]`:`${e}[${Math.floor(t/4)}][${t%4}]`:n>1?`${e}[${t}]`:e,un=(e,t,n,r,i)=>{let a=typeof n=="number",s=a?n:n.length,u=[...new Array(s).keys()],l=s<2?"u32":s<=4?`vec${s}<u32>`:`array<u32, ${s}>`,c=Wn(t,i),f=typeof c=="string"?c:c[1],p=typeof c=="string"?c:c[0],g={indices:l,value:f,storage:p,tensor:t},_=N=>typeof N=="string"?N:`${N}u`,y={offsetToIndices:!1,indicesToOffset:!1,broadcastedIndicesToOffset:!1,set:!1,setByIndices:!1,get:!1,getByIndices:!1},w=a?"uniforms.":"",k=`${w}${e}_shape`,x=`${w}${e}_strides`,b="";for(let N=0;N<s-1;N++)b+=`
    let dim${N} = current / ${j(x,N,s)};
    let rest${N} = current % ${j(x,N,s)};
    indices[${N}] = dim${N};
    current = rest${N};
    `;b+=`indices[${s-1}] = current;`;let T=s<2?"":`
  fn o2i_${e}(offset: u32) -> ${g.indices} {
    var indices: ${g.indices};
    var current = offset;
    ${b}
    return indices;
  }`,S=N=>(y.offsetToIndices=!0,s<2?N:`o2i_${e}(${N})`),E=[];if(s>=2)for(let N=s-1;N>=0;N--)E.push(`${j(x,N,s)} * (indices[${N}])`);let A=s<2?"":`
  fn i2o_${e}(indices: ${g.indices}) -> u32 {
    return ${E.join("+")};
  }`,z=N=>(y.indicesToOffset=!0,s<2?N:`i2o_${e}(${N})`),v=(...N)=>s===0?"0u":`${g.indices}(${N.map(_).join(",")})`,D=(N,Q)=>s<2?`${N}`:`${j(N,Q,s)}`,q=(N,Q,K)=>s<2?`${N}=${K};`:`${j(N,Q,s)}=${K};`,Y={},W=(N,Q)=>{y.broadcastedIndicesToOffset=!0;let K=`${Q.name}broadcastedIndicesTo${e}Offset`;if(K in Y)return`${K}(${N})`;let V=[];for(let $e=s-1;$e>=0;$e--){let Oe=Q.indicesGet("outputIndices",$e+Q.rank-s);V.push(`${D(x,$e)} * (${Oe} % ${D(k,$e)})`)}return Y[K]=`fn ${K}(outputIndices: ${Q.type.indices}) -> u32 {
             return ${V.length>0?V.join("+"):"0u"};
           }`,`${K}(${N})`},H=(N,Q)=>(()=>{if(g.storage===g.value)return`${e}[${N}]=${Q};`;if(g.storage==="vec2<u32>"&&g.value==="i32")return`${e}[${N}]=vec2<u32>(u32(${Q}), select(0u, 0xFFFFFFFFu, ${Q} < 0));`;if(g.storage==="vec2<u32>"&&g.value==="u32")return`${e}[${N}]=vec2<u32>(u32(${Q}), 0u);`;if(g.storage==="u32"&&g.value==="vec4<bool>")return`${e}[${N}]=dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(${Q}));`;throw new Error(`not supported combination of storage type ${g.storage} and value type ${g.value} yet`)})(),oe=N=>(()=>{if(g.storage===g.value)return`${e}[${N}]`;if(g.storage==="vec2<u32>"&&g.value==="i32")return`i32(${e}[${N}].x)`;if(g.storage==="vec2<u32>"&&g.value==="u32")return`u32(${e}[${N}].x)`;if(g.storage==="u32"&&g.value==="vec4<bool>")return`vec4<bool>(bool(${e}[${N}] & 0xFFu), bool(${e}[${N}] & 0xFF00u), bool(${e}[${N}] & 0xFF0000u), bool(${e}[${N}] & 0xFF000000u))`;throw new Error(`not supported combination of storage type ${g.storage} and value type ${g.value} yet`)})(),O=s<2?"":`
  fn get_${e}ByIndices(indices: ${g.indices}) -> ${f} {
    return ${oe(`i2o_${e}(indices)`)};
  }`,P=s<2?"":(()=>{let N=u.map(K=>`d${K}: u32`).join(", "),Q=u.map(K=>`d${K}`).join(", ");return`
  fn get_${e}(${N}) -> ${f} {
    return get_${e}ByIndices(${v(Q)});
  }`})(),ee=(...N)=>{if(N.length!==s)throw new Error(`indices length must be ${s}`);let Q=N.map(_).join(",");return s===0?oe("0u"):s===1?oe(Q[0]):(y.get=!0,y.getByIndices=!0,y.indicesToOffset=!0,`get_${e}(${Q})`)},te=N=>s<2?oe(N):(y.getByIndices=!0,y.indicesToOffset=!0,`get_${e}ByIndices(${N})`),Z=s<2?"":`
  fn set_${e}ByIndices(indices: ${g.indices}, value: ${f}) {
    ${H(`i2o_${e}(indices)`,"value")}
  }`,ie=s<2?"":(()=>{let N=u.map(K=>`d${K}: u32`).join(", "),Q=u.map(K=>`d${K}`).join(", ");return`
  fn set_${e}(${N}, value: ${f}) {
    set_${e}ByIndices(${v(Q)}, value);
  }`})();return{impl:()=>{let N=[],Q=!1;return y.offsetToIndices&&(N.push(T),Q=!0),y.indicesToOffset&&(N.push(A),Q=!0),y.broadcastedIndicesToOffset&&(Object.values(Y).forEach(K=>N.push(K)),Q=!0),y.set&&(N.push(ie),Q=!0),y.setByIndices&&(N.push(Z),Q=!0),y.get&&(N.push(P),Q=!0),y.getByIndices&&(N.push(O),Q=!0),!a&&Q&&N.unshift(`const ${k} = ${g.indices}(${n.join(",")});`,`const ${x} = ${g.indices}(${M.computeStrides(n).join(",")});`),N.join(`
`)},type:g,offsetToIndices:S,indicesToOffset:z,broadcastedIndicesToOffset:W,indices:v,indicesGet:D,indicesSet:q,set:(...N)=>{if(N.length!==s+1)throw new Error(`indices length must be ${s}`);let Q=N[s];if(typeof Q!="string")throw new Error("value must be string");let K=N.slice(0,s).map(_).join(",");return s===0?H("0u",Q):s===1?H(K[0],Q):(y.set=!0,y.setByIndices=!0,y.indicesToOffset=!0,`set_${e}(${K}, ${Q})`)},setByOffset:H,setByIndices:(N,Q)=>s<2?H(N,Q):(y.setByIndices=!0,y.indicesToOffset=!0,`set_${e}ByIndices(${N}, ${Q});`),get:ee,getByOffset:oe,getByIndices:te,usage:r,name:e,strides:x,shape:k,rank:s}},R=(e,t,n,r=1)=>un(e,t,n,"input",r),F=(e,t,n,r=1)=>un(e,t,n,"output",r),up=(e,t,n)=>un(e,t,n,"atomicOutput",1),ga=(e,t,n,r=1)=>un(e,t,n,"internal",r),gu=class{constructor(e,t){this.normalizedDispatchGroup=e,this.limits=t,this.internalVariables=[],this.variables=[],this.uniforms=[],this.variableIndex=0}guardAgainstOutOfBoundsWorkgroupSizes(e){return`if (global_idx >= ${typeof e=="number"?`${e}u`:e}) { return; }`}mainStart(e=Yt){let t=typeof e=="number"?e:e[0],n=typeof e=="number"?1:e[1],r=typeof e=="number"?1:e[2];if(t>this.limits.maxComputeWorkgroupSizeX||n>this.limits.maxComputeWorkgroupSizeY||r>this.limits.maxComputeWorkgroupSizeZ)throw new Error(`workgroup size [${t}, ${n}, ${r}] exceeds the maximum workgroup size [${this.limits.maxComputeWorkgroupSizeX}, ${this.limits.maxComputeWorkgroupSizeY}, ${this.limits.maxComputeWorkgroupSizeZ}].`);if(t*n*r>this.limits.maxComputeInvocationsPerWorkgroup)throw new Error(`workgroup size [${t}, ${n}, ${r}] exceeds the maximum workgroup invocations ${this.limits.maxComputeInvocationsPerWorkgroup}.`);let i=this.normalizedDispatchGroup[1]===1&&this.normalizedDispatchGroup[2]===1,a=i?`@builtin(global_invocation_id) global_id : vec3<u32>,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(local_invocation_id) local_id : vec3<u32>`:`@builtin(global_invocation_id) global_id : vec3<u32>,
                                             @builtin(local_invocation_id) local_id : vec3<u32>,
    @builtin(local_invocation_index) local_idx : u32,
    @builtin(workgroup_id) workgroup_id : vec3<u32>,
    @builtin(num_workgroups) num_workgroups : vec3<u32>`,s=i?`let global_idx = global_id.x;
         let workgroup_index = workgroup_id.x;`:`let workgroup_index = workgroup_id.z * num_workgroups[0] * num_workgroups[1] +
             workgroup_id.y * num_workgroups[0] + workgroup_id.x;
         let global_idx = workgroup_index * ${t*n*r}u + local_idx;`;return`@compute @workgroup_size(${t}, ${n}, ${r})
  fn main(${a}) {
    ${s}
  `}appendVariableUniforms(e){e.rank!==0&&(e.shape.startsWith("uniforms.")&&this.uniforms.push({name:e.shape.replace("uniforms.",""),type:"u32",length:e.rank}),e.strides.startsWith("uniforms.")&&this.uniforms.push({name:e.strides.replace("uniforms.",""),type:"u32",length:e.rank}))}declareVariable(e,t){if(e.usage==="internal")throw new Error("cannot use internal variable with declareVariable(). use registerInternalVariables() instead.");this.variables.push(e),this.appendVariableUniforms(e);let n=e.usage==="input"?"read":"read_write",r=e.usage==="atomicOutput"?"atomic<i32>":e.type.storage;return`@group(0) @binding(${t}) var<storage, ${n}> ${e.name}: array<${r}>;`}declareVariables(...e){return e.map(t=>this.declareVariable(t,this.variableIndex++)).join(`
`)}registerInternalVariable(e){if(e.usage!=="internal")throw new Error("cannot use input or output variable with registerInternalVariable(). use declareVariables() instead.");this.internalVariables.push(e),this.appendVariableUniforms(e)}registerInternalVariables(...e){return e.forEach(t=>this.registerInternalVariable(t)),this}registerUniform(e,t,n=1){return this.uniforms.push({name:e,type:t,length:n}),this}registerUniforms(e){return this.uniforms=this.uniforms.concat(e),this}uniformDeclaration(){if(this.uniforms.length===0)return"";let e=[];for(let{name:t,type:n,length:r}of this.uniforms)if(r&&r>4)n==="f16"?e.push(`@align(16) ${t}:array<mat2x4<${n}>, ${Math.ceil(r/8)}>`):e.push(`${t}:array<vec4<${n}>, ${Math.ceil(r/4)}>`);else{let i=r==null||r===1?n:`vec${r}<${n}>`;e.push(`${t}:${i}`)}return`
      struct Uniforms { ${e.join(", ")} };
      @group(0) @binding(${this.variableIndex}) var<uniform> uniforms: Uniforms;`}get additionalImplementations(){return this.uniformDeclaration()+this.variables.map(e=>e.impl()).join(`
`)+this.internalVariables.map(e=>e.impl()).join(`
`)}get variablesInfo(){if(this.uniforms.length===0)return;let e=t=>[12,10,1,6][["u32","f16","f32","i32"].indexOf(t)];return this.uniforms.map(t=>[e(t.type),t.length??1])}},lp=(e,t)=>new gu(e,t)}),yu,si,_u,bu,wu,$u,De,dp,cp,wt=U(()=>{"use strict";J(),ne(),Se(),re(),yu=(e,t)=>{if(!e||e.length!==1)throw new Error("Transpose requires 1 input.");if(t.length!==0&&t.length!==e[0].dims.length)throw new Error(`perm size ${t.length} does not match input rank ${e[0].dims.length}`)},si=(e,t)=>t.length!==0?t:[...new Array(e).keys()].reverse(),_u=(e,t)=>M.sortBasedOnPerm(e,si(e.length,t)),bu=(e,t,n,r)=>{let i=`fn perm(i: ${r.type.indices}) -> ${n.type.indices} {
    var a: ${n.type.indices};`;for(let a=0;a<t;++a)i+=`a[${e[a]}]=i[${a}];`;return i+="return a;}"},wu=(e,t)=>{let n=[],r=[];for(let i=0;i<e.length;++i)e[i]!==1&&n.push(e[i]),e[t[i]]!==1&&r.push(t[i]);return{newShape:n,newPerm:r}},$u=(e,t)=>{let n=0;for(let r=0;r<e.length;++r)if(t[e[r]]!==1){if(e[r]<n)return!1;n=e[r]}return!0},De=(e,t)=>{let n=e.dataType,r=e.dims.length,i=si(r,t),a=_u(e.dims,i),s=e.dims,u=a,l=r<2||$u(i,e.dims),c;if(l)return c=y=>{let w=R("input",n,s,4),k=F("output",n,u,4);return`
  ${y.registerUniform("output_size","u32").declareVariables(w,k)}
  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    output[global_idx] = input[global_idx];
  }`},{name:"TransposeCopy",shaderCache:{inputDependencies:["type"]},getRunData:()=>{let y=M.size(a);return{outputs:[{dims:a,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(y/64/4)},programUniforms:[{type:12,data:Math.ceil(y/4)}]}},getShaderSource:c};let{newShape:f,newPerm:p}=wu(e.dims,i),g=M.areEqual(p,[2,3,1]),_=M.areEqual(p,[3,1,2]);if(f.length===2||g||_){s=g?[f[0],f[1]*f[2]]:_?[f[0]*f[1],f[2]]:f,u=[s[1],s[0]];let y=16;return c=w=>{let k=R("a",n,s.length),x=F("output",n,u.length);return`
  ${w.registerUniform("output_size","u32").declareVariables(k,x)}
  var<workgroup> tile : array<array<${x.type.value}, ${y+1}>, ${y}>;
  ${w.mainStart([y,y,1])}
    let stride = (uniforms.output_shape[1] - 1) / ${y} + 1;
    let workgroup_id_x = workgroup_index % stride;
    let workgroup_id_y = workgroup_index / stride;
    let input_col = workgroup_id_y * ${y}u + local_id.x;
    let input_row = workgroup_id_x * ${y}u + local_id.y;
    if (input_row < uniforms.a_shape[0] && input_col < uniforms.a_shape[1]) {
      tile[local_id.y][local_id.x] = ${k.getByIndices(`${k.type.indices}(input_row, input_col)`)};
    }
    workgroupBarrier();

    let output_col = workgroup_id_x * ${y}u + local_id.x;
    let output_row = workgroup_id_y * ${y}u + local_id.y;
    if (output_row < uniforms.output_shape[0] && output_col < uniforms.output_shape[1]) {
      ${x.setByIndices(`${x.type.indices}(output_row, output_col)`,"tile[local_id.x][local_id.y]")}
    }
  }`},{name:"TransposeShared",shaderCache:{inputDependencies:["type"]},getRunData:()=>{let w=M.size(a);return{outputs:[{dims:a,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(u[1]/y),y:Math.ceil(u[0]/y)},programUniforms:[{type:12,data:w},...X(s,u)]}},getShaderSource:c}}return c=y=>{let w=R("a",n,s.length),k=F("output",n,u.length);return`
  ${y.registerUniform("output_size","u32").declareVariables(w,k)}

  ${bu(i,r,w,k)}

  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${k.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${k.setByOffset("global_idx",w.getByIndices("aIndices"))}
  }`},{name:"Transpose",shaderCache:{hint:`${t}`,inputDependencies:["rank"]},getRunData:()=>{let y=M.size(a);return{outputs:[{dims:a,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(y/64)},programUniforms:[{type:12,data:y},...X(s,u)]}},getShaderSource:c}},dp=(e,t)=>{yu(e.inputs,t.perm),e.compute(De(e.inputs[0],t.perm))},cp=e=>fe({perm:e.perm})}),xu,vu,ku,Su,Tu,Iu,Eu,Au,Cu,zu,Ge,pp,fp,hp,mp,gp,yp,_p,bp,wp,$p,Ay=U(()=>{"use strict";J(),ne(),re(),ya(),wt(),xu={max:"select(bestValue, candidate, candidate > bestValue)",min:"select(bestValue, candidate, candidate < bestValue)",mean:"bestValue + candidate",sum:"bestValue + candidate",prod:"bestValue * candidate",sumSquare:"bestValue + candidate * candidate",logSumExp:"bestValue + exp(candidate)",l1:"bestValue + abs(candidate)",l2:"bestValue + candidate * candidate",logSum:"bestValue + candidate"},vu={max:"select(bestValue, candidate, candidate > bestValue)",min:"select(bestValue, candidate, candidate < bestValue)",mean:"bestValue + candidate",sum:"bestValue + candidate",prod:"bestValue * candidate",sumSquare:"bestValue + candidate",logSumExp:"bestValue + candidate",l1:"bestValue + candidate",l2:"bestValue + candidate",logSum:"bestValue + candidate"},ku={max:"_A[offset]",min:"_A[offset]",mean:"0",sum:"0",prod:"1",sumSquare:"0",logSumExp:"0",l1:"0",l2:"0",logSum:"0"},Su={max:"bestValue",min:"bestValue",sum:"bestValue",prod:"bestValue",sumSquare:"bestValue",logSumExp:"log(bestValue)",l1:"bestValue",l2:"sqrt(bestValue)",logSum:"log(bestValue)"},Tu=(e,t)=>{let n=[];for(let r=t-e;r<t;++r)n.push(r);return n},Iu=(e,t)=>{let n=[],r=e.length;for(let a=0;a<r;a++)t.indexOf(a)===-1&&n.push(e[a]);let i=t.map(a=>e[a]);return[n,i]},Eu=(e,t)=>{let n=e.length+t.length,r=[],i=0;for(let a=0;a<n;a++)t.indexOf(a)===-1?r.push(e[i++]):r.push(1);return r},Au=(e,t)=>{for(let n=0;n<e.length;++n)if(e[e.length-n-1]!==t-1-n)return!1;return!0},Cu=(e,t)=>{let n=[];if(!Au(e,t)){for(let r=0;r<t;++r)e.indexOf(r)===-1&&n.push(r);e.forEach(r=>n.push(r))}return n},zu=(e,t,n,r,i,a,s)=>{let u=n[0].dims,l=M.size(a),c=M.size(s),f=R("_A",n[0].dataType,u),p=F("output",i,a),g=64;l===1&&(g=256);let _=`
          var<workgroup> aBestValues : array<f32, ${g}>;
       `,y=w=>`
        ${w.registerUniform("reduceSize","u32").declareVariables(f,p)}
        ${_}
        fn DIV_CEIL(a : u32, b : u32) -> u32 {
          return ((a - 1u) / b + 1u);
         }
         ${w.mainStart(g)}

          let outputIndex = global_idx / ${g};
          let offset = outputIndex * uniforms.reduceSize;

          var bestValue = f32(${ku[r]});
          let Length = uniforms.reduceSize;
          for (var k = local_idx; k < Length; k = k + ${g}) {
           let candidate = f32(${f.getByOffset("offset + k")});
           bestValue = ${xu[r]};
          }
          aBestValues[local_idx] = bestValue;
          workgroupBarrier();

         var reduceSize = min(Length, ${g}u);
         for (var currentSize = reduceSize / 2u; reduceSize > 1u;
             currentSize = reduceSize / 2u) {
           let interval = DIV_CEIL(reduceSize, 2u);
           if (local_idx < currentSize) {
            let candidate = aBestValues[local_idx + interval];
            bestValue = ${vu[r]};
            aBestValues[local_idx] = bestValue;
           }
           reduceSize = interval;
           workgroupBarrier();
         }

         if (local_idx == 0u) {
          ${p.setByOffset("outputIndex",`${r==="mean"?`${p.type.storage}(bestValue / f32(uniforms.reduceSize))`:`${p.type.storage}(${Su[r]})`}`)};
         }
        }`;return{name:e,shaderCache:{hint:`${t};${g}`,inputDependencies:["type"]},getShaderSource:y,getRunData:()=>({outputs:[{dims:a,dataType:i}],dispatchGroup:{x:l},programUniforms:[{type:12,data:c}]})}},Ge=(e,t,n,r)=>{let i=e.inputs.length===1?n:Hi(e.inputs,n),a=i.axes;a.length===0&&!i.noopWithEmptyAxes&&(a=e.inputs[0].dims.map((_,y)=>y));let s=M.normalizeAxes(a,e.inputs[0].dims.length),u=s,l=e.inputs[0],c=Cu(u,e.inputs[0].dims.length);c.length>0&&(l=e.compute(De(e.inputs[0],c),{inputs:[0],outputs:[-1]})[0],u=Tu(u.length,l.dims.length));let[f,p]=Iu(l.dims,u),g=f;i.keepDims&&(g=Eu(f,s)),e.compute(zu(t,i.cacheKey,[l],r,e.inputs[0].dataType,g,p),{inputs:[l]})},pp=(e,t)=>{Ge(e,"ReduceMeanShared",t,"mean")},fp=(e,t)=>{Ge(e,"ReduceL1Shared",t,"l1")},hp=(e,t)=>{Ge(e,"ReduceL2Shared",t,"l2")},mp=(e,t)=>{Ge(e,"ReduceLogSumExpShared",t,"logSumExp")},gp=(e,t)=>{Ge(e,"ReduceMaxShared",t,"max")},yp=(e,t)=>{Ge(e,"ReduceMinShared",t,"min")},_p=(e,t)=>{Ge(e,"ReduceProdShared",t,"prod")},bp=(e,t)=>{Ge(e,"ReduceSumShared",t,"sum")},wp=(e,t)=>{Ge(e,"ReduceSumSquareShared",t,"sumSquare")},$p=(e,t)=>{Ge(e,"ReduceLogSumShared",t,"logSum")}}),Fe,Ou,rr,Hi,Ve,Mu,Ru,Bu,Nu,Du,Uu,Pu,Lu,qu,Wu,He,xp,vp,kp,Sp,Tp,Ip,Ep,Ap,Cp,zp,ya=U(()=>{"use strict";J(),ne(),Se(),re(),Ay(),Fe=e=>{if(!e||e.length===0||e.length>2)throw new Error("Reduce op requires 1 or 2 inputs.");if(e.length===2&&e[1].dims.length!==1)throw new Error("Invalid axes input dims.")},Ou=e=>["","",`var value = ${e.getByIndices("input_indices")};`,""],rr=(e,t,n,r,i,a,s=!1,u=!1)=>{let l=[],c=n[0].dims,f=c.length,p=M.normalizeAxes(i,f),g=!u&&p.length===0;c.forEach((w,k)=>{g||p.indexOf(k)>=0?s&&l.push(1):l.push(w)});let _=l.length,y=M.size(l);return{name:e,shaderCache:t,getShaderSource:w=>{let k=[],x=R("_A",n[0].dataType,f),b=F("output",a,_),T=r(x,b,p),S=T[2];for(let E=0,A=0;E<f;E++)g||p.indexOf(E)>=0?(s&&A++,S=`for(var j${E}: u32 = 0; j${E} < ${c[E]}; j${E}++) {
                  ${T[2].includes("last_index")?`let last_index = j${E};`:""}
                  ${x.indicesSet("input_indices",E,`j${E}`)}
                  ${S}
                }`):(k.push(`${x.indicesSet("input_indices",E,b.indicesGet("output_indices",A))};`),A++);return`

        ${w.registerUniform("output_size","u32").declareVariables(x,b)}

        ${w.mainStart()}
          ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          var input_indices: ${x.type.indices};
          let output_indices = ${b.offsetToIndices("global_idx")};

          ${k.join(`
`)}
          ${T[0]}       // init ops for reduce max/min
          ${T[1]}
          ${S}
          ${T[3]}
          ${T.length===4?b.setByOffset("global_idx","value"):T.slice(4).join(`
`)}
        }`},getRunData:()=>({outputs:[{dims:l,dataType:a}],dispatchGroup:{x:Math.ceil(y/64)},programUniforms:[{type:12,data:y},...X(c,l)]})}},Hi=(e,t)=>{let n=[];return e[1].dims[0]>0&&e[1].getBigInt64Array().forEach(r=>n.push(Number(r))),fe({axes:n,keepDims:t.keepDims,noopWithEmptyAxes:t.noopWithEmptyAxes})},Ve=(e,t,n,r)=>{let i=e.inputs,a=i.length===1?n:Hi(i,n);e.compute(rr(t,{hint:a.cacheKey,inputDependencies:["rank"]},[i[0]],a.noopWithEmptyAxes&&a.axes.length===0?Ou:r,a.axes,i[0].dataType,a.keepDims,a.noopWithEmptyAxes),{inputs:[0]})},Mu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceLogSum",t,(n,r)=>[`var value = ${r.type.storage}(0);`,"",`value += ${n.getByIndices("input_indices")};`,"value = log(value);"])},Ru=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceL1",t,(n,r)=>[`var value = ${r.type.storage}(0);`,"",`value += abs(${n.getByIndices("input_indices")});`,""])},Bu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceL2",t,(n,r)=>[`var t = ${r.type.value}(0); var value = ${r.type.value}(0);`,"",`t = ${n.getByIndices("input_indices")}; value += (t * t);`,"value = sqrt(value);"])},Nu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceLogSumExp",t,(n,r)=>[`var value = ${r.type.storage}(0);`,"",`value += exp(${n.getByIndices("input_indices")});`,"value = log(value);"])},Du=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceMax",t,(n,r,i)=>{let a=[];for(let s=0;s<n.rank;s++)(i.indexOf(s)>=0||i.length===0)&&a.push(n.indicesSet("input_indices",s,0));return[`${a.join(`
`)}`,`var value = ${n.getByIndices("input_indices")};`,`value = max(value, ${n.getByIndices("input_indices")});`,""]})},Uu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceMean",t,(n,r,i)=>{let a=1;for(let s=0;s<n.rank;s++)(i.indexOf(s)>=0||i.length===0)&&(a*=e.inputs[0].dims[s]);return["var sum = f32(0);","",`sum += f32(${n.getByIndices("input_indices")});`,`let value = ${r.type.value}(sum / ${a});`]})},Pu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceMin",t,(n,r,i)=>{let a=[];for(let s=0;s<n.rank;s++)(i.indexOf(s)>=0||i.length===0)&&a.push(`input_indices[${s}] = 0;`);return[`${a.join(`
`)}`,`var value = ${n.getByIndices("input_indices")};`,`value = min(value, ${n.getByIndices("input_indices")});`,""]})},Lu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceProd",t,(n,r)=>[`var value = ${r.type.storage}(1);`,"",`value *= ${n.getByIndices("input_indices")};`,""])},qu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceSum",t,(n,r)=>[`var value = ${r.type.storage}(0);`,"",`value += ${n.getByIndices("input_indices")};`,""])},Wu=(e,t)=>{Fe(e.inputs),Ve(e,"ReduceSumSquare",t,(n,r)=>[`var t = ${r.type.value}(0); var value = ${r.type.value}(0);`,"",`t = ${n.getByIndices("input_indices")}; value += t * t;`,""])},He=(e,t,n)=>{if(t.length===0)return n;let r=1,i=1;for(let a=0;a<t.length;a++)t.indexOf(a)===-1?r*=e[a]:i*=e[a];return i<32&&r>1024},xp=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Uu(e,t):pp(e,t)},vp=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Ru(e,t):fp(e,t)},kp=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Bu(e,t):hp(e,t)},Sp=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Nu(e,t):mp(e,t)},Tp=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Du(e,t):gp(e,t)},Ip=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Pu(e,t):yp(e,t)},Ep=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Lu(e,t):_p(e,t)},Ap=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?qu(e,t):bp(e,t)},Cp=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Wu(e,t):wp(e,t)},zp=(e,t)=>{He(e.inputs[0].dims,t.axes,t.noopWithEmptyAxes)?Mu(e,t):$p(e,t)}}),oi,Op,Mp,ji,Cy=U(()=>{"use strict";J(),Se(),ya(),oi=e=>{if(!e||e.length===0||e.length>2)throw new Error("ArgMinMaxOp op requires 1 or 2 inputs.");if(e[0].dataType!==1)throw new Error("Invalid input type.")},Op=(e,t)=>{oi(e.inputs);let n=(r,i,a)=>{let s=[];for(let u=0;u<r.rank;u++)(a.indexOf(u)>=0||a.length===0)&&s.push(`input_indices[${u}] = 0;`);return[`${s.join(`
`)}`,`var value = ${r.getByIndices("input_indices")};
var best_index : i32 = 0;`,`if (${r.getByIndices("input_indices")} ${t.selectLastIndex>0?"<=":"<"} value) {
         value = ${r.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`,"",i.setByOffset("global_idx","best_index")]};e.compute(rr("ArgMin",{hint:t.cacheKey,inputDependencies:["rank"]},[e.inputs[0]],n,[t.axis],7,t.keepDims),{inputs:[0]})},Mp=(e,t)=>{oi(e.inputs);let n=(r,i,a)=>{let s=[];for(let u=0;u<r.rank;u++)(a.indexOf(u)>=0||a.length===0)&&s.push(`input_indices[${u}] = 0;`);return[`${s.join(`
`)}`,`var value = ${r.getByIndices("input_indices")};
var best_index : i32 = 0;`,`if (${r.getByIndices("input_indices")} ${t.selectLastIndex>0?">=":">"} value) {
         value = ${r.getByIndices("input_indices")};
         best_index = i32(last_index);
       }`,"",i.setByOffset("global_idx","best_index")]};e.compute(rr("argMax",{hint:t.cacheKey,inputDependencies:["rank"]},[e.inputs[0]],n,[t.axis],7,t.keepDims),{inputs:[0]})},ji=e=>fe(e)}),Gu,Gn,Fu,Vu,Hu,$n,ju,Rp,_a=U(()=>{"use strict";J(),ne(),ma(),re(),Gu=(e,t)=>{let n=e[0],r=e[1],i=e[2],a=e[3],s=e[4],u=e[5];if(s&&u)throw new Error("Attention cannot have both past and attention_bias");if(n.dims.length!==3)throw new Error('Input "input" must have 3 dimensions');let l=n.dims[0],c=n.dims[1],f=n.dims[2];if(i.dims.length!==1)throw new Error('Input "bias" is expected to have 1 dimensions');if(r.dims.length!==2)throw new Error('Input "weights" is expected to have 2 dimensions');if(r.dims[0]!==f)throw new Error("Input 1 dimension 0 should have same length as dimension 2 of input 0");if(i.dims[0]!==r.dims[1])throw new Error('Input "bias" dimension 0 should have same length as dimension 1 of input "weights"');let p=i.dims[0]/3,g=p,_=g;if(t.qkvHiddenSizes.length>0){if(t.qkvHiddenSizes.length!==3)throw new Error("qkv_hidden_sizes attribute should have 3 elements");for(let T of t.qkvHiddenSizes)if(T%t.numHeads!==0)throw new Error("qkv_hidden_sizes should be divisible by num_heads");p=t.qkvHiddenSizes[0],g=t.qkvHiddenSizes[1],_=t.qkvHiddenSizes[2]}let y=c;if(p!==g)throw new Error("qkv_hidden_sizes first element should be same as the second");if(i.dims[0]!==p+g+_)throw new Error('Input "bias" dimension 0 should have same length as sum of Q/K/V hidden sizes');let w=0;if(s){if(g!==_)throw new Error('Input "past" expect k_hidden_size == v_hidden_size');if(s.dims.length!==5)throw new Error('Input "past" must have 5 dimensions');if(s.dims[0]!==2)throw new Error('Input "past" first dimension must be 2');if(s.dims[1]!==l)throw new Error('Input "past" second dimension must be batch_size');if(s.dims[2]!==t.numHeads)throw new Error('Input "past" third dimension must be num_heads');if(s.dims[4]!==g/t.numHeads)throw new Error('Input "past" fifth dimension must be k_hidden_size / num_heads');t.pastPresentShareBuffer||(w=s.dims[3])}let k=y+w,x=-1,b=0;if(a)throw new Error("Mask not supported");if(s)throw new Error("past is not supported");if(u){if(u.dims.length!==4)throw new Error('Input "attention_bias" must have 4 dimensions');if(u.dims[0]!==l||u.dims[1]!==t.numHeads||u.dims[2]!==c||u.dims[3]!==k)throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)')}return{batchSize:l,sequenceLength:c,pastSequenceLength:w,kvSequenceLength:y,totalSequenceLength:k,maxSequenceLength:x,inputHiddenSize:f,hiddenSize:p,vHiddenSize:_,headSize:Math.floor(p/t.numHeads),vHeadSize:Math.floor(_/t.numHeads),numHeads:t.numHeads,isUnidirectional:!1,pastPresentShareBuffer:!1,maskFilterValue:t.maskFilterValue,maskType:b,scale:t.scale,broadcastResPosBias:!1,passPastInKv:!1,qkvFormat:1}},Gn=(e,t,n)=>t&&e?`
      let total_sequence_length_input = u32(${t.getByOffset("0")});
      let present_sequence_length = max(total_sequence_length_input, uniforms.past_sequence_length);
      let is_subsequent_prompt: bool = sequence_length > 1 && sequence_length != total_sequence_length_input;
      let is_first_prompt: bool = is_subsequent_prompt == false && sequence_length == total_sequence_length_input;
      total_sequence_length = u32(${e?.getByOffset("batchIdx")}) + 1;
      var past_sequence_length: u32 = 0;
      if (is_first_prompt == false) {
        past_sequence_length = total_sequence_length - sequence_length;
      }
       `:`
    ${n?"let past_sequence_length = uniforms.past_sequence_length":""};
    let present_sequence_length = total_sequence_length;
    `,Fu=(e,t,n,r,i,a,s,u)=>{let l=ke(s?1:a),c=64,f=a/l;f<c&&(c=32);let p=Math.ceil(a/l/c),g=[{type:12,data:t},{type:12,data:n},{type:12,data:r},{type:12,data:i},{type:12,data:f},{type:12,data:p}],_=Ee(e.dataType,l),y=Ie(1,l),w=["type"];s&&w.push("type"),u&&w.push("type");let k=x=>{let b=F("x",e.dataType,e.dims,l),T=[b],S=s?R("seq_lens",s.dataType,s.dims):void 0;S&&T.push(S);let E=u?R("total_sequence_length_input",u.dataType,u.dims):void 0;E&&T.push(E);let A=Ie(e.dataType),z=[{name:"batch_size",type:"u32"},{name:"num_heads",type:"u32"},{name:"past_sequence_length",type:"u32"},{name:"sequence_length",type:"u32"},{name:"total_sequence_length",type:"u32"},{name:"elements_per_thread",type:"u32"}];return`
  var<workgroup> thread_max: array<f32, ${c}>;
  var<workgroup> thread_sum: array<f32, ${c}>;
  ${x.registerUniforms(z).declareVariables(...T)}
  ${x.mainStart([c,1,1])}
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let sequence_length = uniforms.sequence_length;
    var total_sequence_length = uniforms.total_sequence_length;
    ${Gn(S,E,!1)}
    let local_offset = local_idx * uniforms.elements_per_thread;
    let offset = (global_idx / ${c}) * uniforms.total_sequence_length + local_offset;
    let seq_causal_length = ${s?"u32(past_sequence_length + workgroup_id.y + 1)":"total_sequence_length"};
    var thread_max_vector = ${y}(-3.4028234663852886e+38f);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      thread_max_vector = max(${y}(x[offset + i]), thread_max_vector);
    }
    thread_max[local_idx] = ${(()=>{switch(l){case 1:return"thread_max_vector";case 2:return"max(thread_max_vector.x, thread_max_vector.y)";case 4:return"max(max(thread_max_vector.x, thread_max_vector.y), max(thread_max_vector.z, thread_max_vector.w))";default:throw new Error(`Unsupported components: ${l}`)}})()};
    workgroupBarrier();

    var max_value =  f32(-3.4028234663852886e+38f);
    for (var i = 0u; i < ${c}; i++) {
      max_value = max(thread_max[i], max_value);
    }

    var sum_vector = ${y}(0);
    for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
      sum_vector += exp(${y}(x[offset + i]) - max_value);
    }
    thread_sum[local_idx] = ${(()=>{switch(l){case 1:return"sum_vector";case 2:return"sum_vector.x + sum_vector.y";case 4:return"sum_vector.x + sum_vector.y + sum_vector.z + sum_vector.w";default:throw new Error(`Unsupported components: ${l}`)}})()};
    workgroupBarrier();

    var sum: f32 = 0;
    for (var i = 0u; i < ${c}; i++) {
      sum += thread_sum[i];
    }

    if (sum == 0) {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        x[offset + i] = ${b.type.value}(${A}(1.0) / ${A}(seq_causal_length));
      }
    } else {
      for (var i: u32 = 0; i < uniforms.elements_per_thread && i + local_offset < seq_causal_length; i++) {
        var f32input = ${y}(x[offset + i]);
        x[offset + i] = ${b.type.value}(exp(f32input - max_value) / sum);
      }
    }
      ${s?`
        for (var total_seq_id: u32 = seq_causal_length; total_seq_id + local_offset < uniforms.total_sequence_length; total_seq_id++) {
          x[offset + total_seq_id] = ${b.type.value}(${A}(0));
        }`:""};
  }`};return{name:"AttentionProbsSoftmax",shaderCache:{hint:`${c};${_};${l}`,inputDependencies:w},getShaderSource:k,getRunData:()=>({outputs:[],dispatchGroup:{x:1,y:i,z:t*n},programUniforms:g})}},Vu=(e,t,n,r,i,a,s,u,l)=>{let c=s+a.kvSequenceLength,f=[a.batchSize,a.numHeads,a.sequenceLength,c],p=e>1&&r,g=a.kvNumHeads?a.kvNumHeads:a.numHeads,_=p?[a.batchSize,g,c,a.headSize]:void 0,y=a.nReps?a.nReps:1,w=a.scale===0?1/Math.sqrt(a.headSize):a.scale,k=ke(a.headSize),x=a.headSize/k,b=12,T={x:Math.ceil(c/b),y:Math.ceil(a.sequenceLength/b),z:a.batchSize*a.numHeads},S=[{type:12,data:a.sequenceLength},{type:12,data:x},{type:12,data:c},{type:12,data:a.numHeads},{type:12,data:a.headSize},{type:1,data:w},{type:12,data:s},{type:12,data:a.kvSequenceLength},{type:12,data:y}],E=p&&r&&M.size(r.dims)>0,A=["type","type"];E&&A.push("type"),i&&A.push("type"),u&&A.push("type"),l&&A.push("type");let z=[{dims:f,dataType:t.dataType,gpuDataType:0}];p&&z.push({dims:_,dataType:t.dataType,gpuDataType:0});let v=D=>{let q=R("q",t.dataType,t.dims,k),Y=R("key",n.dataType,n.dims,k),W=[q,Y];if(E){let Z=R("past_key",r.dataType,r.dims,k);W.push(Z)}i&&W.push(R("attention_bias",i.dataType,i.dims));let H=u?R("seq_lens",u.dataType,u.dims):void 0;H&&W.push(H);let oe=l?R("total_sequence_length_input",l.dataType,l.dims):void 0;oe&&W.push(oe);let O=F("output",t.dataType,f),P=[O];p&&P.push(F("present_key",t.dataType,_,k));let ee=Ie(1,k),te=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"alpha",type:"f32"},{name:"past_sequence_length",type:"u32"},{name:"kv_sequence_length",type:"u32"},{name:"n_reps",type:"u32"}];return`
  const TILE_SIZE = ${b}u;

  var<workgroup> tileQ: array<${q.type.storage}, ${b*b}>;
  var<workgroup> tileK: array<${q.type.storage}, ${b*b}>;
  ${D.registerUniforms(te).declareVariables(...W,...P)}
  ${D.mainStart([b,b,1])}
    // x holds the N and y holds the M
    let headIdx = workgroup_id.z % uniforms.num_heads;
    let kvHeadIdx = ${y===1?"headIdx":"headIdx / uniforms.n_reps"};
    let kv_num_heads = ${y===1?"uniforms.num_heads":"uniforms.num_heads / uniforms.n_reps"};
    let batchIdx = workgroup_id.z / uniforms.num_heads;
    let m = workgroup_id.y * TILE_SIZE;
    let n = workgroup_id.x * TILE_SIZE;
    let sequence_length = uniforms.M;
    var total_sequence_length = uniforms.N;
    ${Gn(H,oe,!0)}
    let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx;
    let qOffset = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
    ${E&&p?"let pastKeyOffset = absKvHeadIdx * uniforms.past_sequence_length * uniforms.K;":""};
    let kOffset = absKvHeadIdx * uniforms.kv_sequence_length * uniforms.K;
    ${p?"let presentKeyOffset = absKvHeadIdx * uniforms.N * uniforms.K;":""}
    var value = ${ee}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (global_id.y < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = q[qOffset + local_id.y * uniforms.K + w + local_id.x];
      }
      if (n + local_id.y < uniforms.N && w + local_id.x < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
      ${E&&p?`
              if (n + local_id.y < past_sequence_length) {
                tileK[idx] = past_key[pastKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
              } else if (n + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
                tileK[idx] = key[kOffset + (n + local_id.y - past_sequence_length) * uniforms.K + w + local_id.x];
              }`:`
          if (n + local_id.y < uniforms.kv_sequence_length) {
            tileK[idx] = key[kOffset + (n + local_id.y) * uniforms.K + w + local_id.x];
          }`}
      ${p?`if (n + local_id.y < present_sequence_length) {
        present_key[presentKeyOffset + (n + local_id.y) * uniforms.K + w + local_id.x] = tileK[idx];
      }`:""}
      }
      workgroupBarrier();

      for (var k: u32 = 0u; k < TILE_SIZE && w+k < uniforms.K; k++) {
          value += ${ee}(tileQ[TILE_SIZE * local_id.y + k] * tileK[TILE_SIZE * local_id.x + k]);
      }

      workgroupBarrier();
    }

    if (global_id.y < uniforms.M && global_id.x < total_sequence_length) {
      let headOffset = workgroup_id.z * uniforms.M * uniforms.N;
      let outputIdx = headOffset + global_id.y * uniforms.N + global_id.x;
      var sum: f32 = ${(()=>{switch(k){case 1:return"value";case 2:return"value.x + value.y";case 4:return"value.x + value.y + value.z + value.w";default:throw new Error(`Unsupported components: ${k}`)}})()};
        output[outputIdx] = ${O.type.value} (sum * uniforms.alpha) + ${i?"attention_bias[outputIdx]":"0.0"};
    }
  }`};return{name:"AttentionProbs",shaderCache:{hint:`${k};${i!==void 0};${r!==void 0};${e}`,inputDependencies:A},getRunData:()=>({outputs:z,dispatchGroup:T,programUniforms:S}),getShaderSource:v}},Hu=(e,t,n,r,i,a,s=void 0,u=void 0)=>{let l=a+i.kvSequenceLength,c=i.nReps?i.nReps:1,f=i.vHiddenSize*c,p=e>1&&r,g=i.kvNumHeads?i.kvNumHeads:i.numHeads,_=p?[i.batchSize,g,l,i.headSize]:void 0,y=[i.batchSize,i.sequenceLength,f],w=12,k={x:Math.ceil(i.vHeadSize/w),y:Math.ceil(i.sequenceLength/w),z:i.batchSize*i.numHeads},x=[{type:12,data:i.sequenceLength},{type:12,data:l},{type:12,data:i.vHeadSize},{type:12,data:i.numHeads},{type:12,data:i.headSize},{type:12,data:f},{type:12,data:a},{type:12,data:i.kvSequenceLength},{type:12,data:c}],b=p&&r&&M.size(r.dims)>0,T=["type","type"];b&&T.push("type"),s&&T.push("type"),u&&T.push("type");let S=[{dims:y,dataType:t.dataType,gpuDataType:0}];p&&S.push({dims:_,dataType:t.dataType,gpuDataType:0});let E=A=>{let z=R("probs",t.dataType,t.dims),v=R("v",n.dataType,n.dims),D=[z,v];b&&D.push(R("past_value",r.dataType,r.dims));let q=s?R("seq_lens",s.dataType,s.dims):void 0;s&&D.push(q);let Y=u?R("total_sequence_length_input",u.dataType,u.dims):void 0;u&&D.push(Y);let W=[F("output",t.dataType,y)];p&&W.push(F("present_value",t.dataType,_));let H=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"v_hidden_size",type:"u32"},{name:"past_sequence_length",type:"u32"},{name:"kv_sequence_length",type:"u32"},{name:"n_reps",type:"u32"}];return`
  const TILE_SIZE = ${w}u;
  var<workgroup> tileQ: array<${z.type.value}, ${w*w}>;
  var<workgroup> tileV: array<${z.type.value}, ${w*w}>;
  ${A.registerUniforms(H).declareVariables(...D,...W)}
  ${A.mainStart([w,w,1])}
   let headIdx = workgroup_id.z % uniforms.num_heads;
   let batchIdx = workgroup_id.z / uniforms.num_heads;
   let kvHeadIdx = ${c===1?"headIdx":"headIdx / uniforms.n_reps"};
   let kv_num_heads = ${c===1?"uniforms.num_heads":"uniforms.num_heads / uniforms.n_reps"};
   let m = global_id.y;
   let n = global_id.x;
   let sequence_length = uniforms.M;
   var total_sequence_length = uniforms.K;
   ${Gn(q,Y,!0)}
   let offsetA = workgroup_id.z * uniforms.M * uniforms.K + m * uniforms.K;
   let absKvHeadIdx = batchIdx * kv_num_heads + kvHeadIdx; // kvHeadIdx is relative to the batch
   ${b&&p?"let pastValueOffset = absKvHeadIdx * uniforms.N * uniforms.past_sequence_length + n;":""};
   let vOffset = absKvHeadIdx * uniforms.N * uniforms.kv_sequence_length + n;
   ${p?"let presentValueOffset = absKvHeadIdx * uniforms.N * uniforms.K + n;":""}
   var value = ${z.type.storage}(0);
   for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileQ[TILE_SIZE * local_id.y + local_id.x] = probs[offsetA + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        var idx = TILE_SIZE * local_id.y + local_id.x;
        ${b&&p?`
        if (w + local_id.y < past_sequence_length) {
          tileV[idx] = past_value[pastValueOffset + (w + local_id.y) * uniforms.N];
        } else if (w + local_id.y - past_sequence_length < uniforms.kv_sequence_length) {
          tileV[idx] = v[vOffset + (w + local_id.y - past_sequence_length) * uniforms.N];
        }
      `:`
            if (w + local_id.y < uniforms.kv_sequence_length) {
              tileV[idx] = v[vOffset + (w + local_id.y) * uniforms.N];
            }`}
        ${p?`
            if (w + local_id.y < present_sequence_length) {
          present_value[presentValueOffset + (w + local_id.y) * uniforms.N] = tileV[idx];
        }`:""}
      }
     workgroupBarrier();
     for (var k: u32 = 0u; k < TILE_SIZE && w+k < total_sequence_length; k++) {
       value += tileQ[TILE_SIZE * local_id.y + k] * tileV[TILE_SIZE * k + local_id.x];
     }
     workgroupBarrier();
   }

   // we need to transpose output from BNSH_v to BSND_v
   if (m < uniforms.M && n < uniforms.N) {
     let outputIdx = batchIdx * uniforms.M * uniforms.v_hidden_size + m * uniforms.v_hidden_size
       + headIdx * uniforms.N + n;
     output[outputIdx] = value;
   }
  }`};return{name:"AttentionScore",shaderCache:{hint:`${r!==void 0};${e}`,inputDependencies:T},getRunData:()=>({outputs:S,dispatchGroup:k,programUniforms:x}),getShaderSource:E}},$n=(e,t,n,r,i,a,s,u,l,c,f=void 0,p=void 0)=>{let g=Math.min(e.outputCount,1+(s?1:0)+(u?1:0)),_=g>1?s:void 0,y=g>1?u:void 0,w=g>1?c.pastSequenceLength:0,k=w+c.kvSequenceLength,x=l&&M.size(l.dims)>0?l:void 0,b=[t,n];_&&M.size(_.dims)>0&&b.push(_),x&&b.push(x),f&&b.push(f),p&&b.push(p);let T=e.compute(Vu(g,t,n,_,x,c,w,f,p),{inputs:b,outputs:g>1?[-1,1]:[-1]})[0];e.compute(Fu(T,c.batchSize,c.numHeads,w,c.sequenceLength,k,f,p),{inputs:f&&p?[T,f,p]:[T],outputs:[]});let S=[T,r];y&&M.size(y.dims)>0&&S.push(y),f&&S.push(f),p&&S.push(p),e.compute(Hu(g,T,r,y,c,w,f,p),{inputs:S,outputs:g>1?[0,2]:[0]})},ju=(e,t)=>{let n=[t.batchSize,t.numHeads,t.sequenceLength,t.headSize],r=t.sequenceLength,i=t.inputHiddenSize,a=t.headSize,s=12,u={x:Math.ceil(t.headSize/s),y:Math.ceil(t.sequenceLength/s),z:t.batchSize*t.numHeads},l=[e.inputs[0],e.inputs[1],e.inputs[2]],c=[{type:12,data:r},{type:12,data:i},{type:12,data:a},{type:12,data:t.numHeads},{type:12,data:t.headSize},{type:12,data:t.hiddenSize},{type:12,data:t.hiddenSize+t.hiddenSize+t.vHiddenSize}],f=p=>{let g=F("output_q",l[0].dataType,n),_=F("output_k",l[0].dataType,n),y=F("output_v",l[0].dataType,n),w=R("input",l[0].dataType,l[0].dims),k=R("weight",l[1].dataType,l[1].dims),x=R("bias",l[2].dataType,l[2].dims),b=w.type.storage,T=[{name:"M",type:"u32"},{name:"K",type:"u32"},{name:"N",type:"u32"},{name:"num_heads",type:"u32"},{name:"head_size",type:"u32"},{name:"hidden_size",type:"u32"},{name:"ldb",type:"u32"}];return`
  const TILE_SIZE = ${s}u;
  var<workgroup> tileInput: array<${b}, ${s*s}>;
  var<workgroup> tileWeightQ: array<${b}, ${s*s}>;
  var<workgroup> tileWeightK: array<${b}, ${s*s}>;
  var<workgroup> tileWeightV: array<${b}, ${s*s}>;
  ${p.registerUniforms(T).declareVariables(w,k,x,g,_,y)}
  ${p.mainStart([s,s,1])}
    let batchIndex = workgroup_id.z / uniforms.num_heads;
    let headNumber = workgroup_id.z % uniforms.num_heads;
    let m = global_id.y;
    let n = global_id.x;

    let inputOffset = batchIndex * (uniforms.M * uniforms.K) + m * uniforms.K;
    let biasOffsetQ = headNumber * uniforms.head_size;
    let biasOffsetK = uniforms.hidden_size + biasOffsetQ;
    let biasOffsetV = uniforms.hidden_size + biasOffsetK;

    var valueQ = ${b}(0);
    var valueK = ${b}(0);
    var valueV = ${b}(0);
    for (var w: u32 = 0u; w < uniforms.K; w += TILE_SIZE) {
      if (m < uniforms.M && w + local_id.x < uniforms.K) {
        tileInput[TILE_SIZE * local_id.y + local_id.x] = input[inputOffset + w + local_id.x];
      }
      if (n < uniforms.N && w + local_id.y < uniforms.K) {
        let offset = n + (w + local_id.y) * uniforms.ldb;
        tileWeightQ[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetQ + offset];
        tileWeightK[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetK + offset];
        tileWeightV[TILE_SIZE * local_id.y + local_id.x] = weight[biasOffsetV + offset];
      }
      workgroupBarrier();
      for (var k: u32 = 0u; k<TILE_SIZE && w+k < uniforms.K; k++) {
        let inputTileOffset = TILE_SIZE * local_id.y + k;
        let weightTileOffset = TILE_SIZE * k + local_id.x;
        valueQ += tileInput[inputTileOffset] * tileWeightQ[weightTileOffset];
        valueK += tileInput[inputTileOffset] * tileWeightK[weightTileOffset];
        valueV += tileInput[inputTileOffset] * tileWeightV[weightTileOffset];
      }

      workgroupBarrier();
    }

    let headOffset = (m * uniforms.N + n) % uniforms.head_size;
    valueQ += bias[headOffset + biasOffsetQ];
    valueK += bias[headOffset + biasOffsetK];
    valueV += bias[headOffset + biasOffsetV];

    let offset = workgroup_id.z * uniforms.M * uniforms.N;
    if (m < uniforms.M && n < uniforms.N) {
      let outputIdx = offset + m * uniforms.N + n;
      output_q[outputIdx] = valueQ;
      output_k[outputIdx] = valueK;
      output_v[outputIdx] = valueV;
    }
  }`};return e.compute({name:"AttentionPrepare",shaderCache:{inputDependencies:["type","type","type"]},getRunData:()=>({outputs:[{dims:n,dataType:e.inputs[0].dataType,gpuDataType:0},{dims:n,dataType:e.inputs[0].dataType,gpuDataType:0},{dims:n,dataType:e.inputs[0].dataType,gpuDataType:0}],dispatchGroup:u,programUniforms:c}),getShaderSource:f},{inputs:l,outputs:[-1,-1,-1]})},Rp=(e,t)=>{let n=Gu(e.inputs,t),[r,i,a]=ju(e,n);return $n(e,r,i,a,e.inputs[4],void 0,void 0,void 0,e.inputs[5],n)}}),Ku,Xu,Yu,Bp,zy=U(()=>{"use strict";qe(),J(),ne(),Se(),re(),Ku=(e,t)=>{if(!e||e.length!==5)throw new Error("BatchNormalization requires 5 inputs");let n=(r,i,a)=>{let s=i.length;if(s!==r.length)throw new Error(`${a}: num dimensions != ${s}`);i.forEach((u,l)=>{if(u!==r[l])throw new Error(`${a}: dim[${l}] do not match`)})};if(e[0].dims.length>1){let r=t.format==="NHWC"?t.spatial?e[0].dims.slice(-1):e[0].dims.slice(-1).concat(e[0].dims.slice(1,e[0].dims.length-1)):e[0].dims.slice(1,t.spatial?2:void 0);n(e[1].dims,r,"Invalid input scale"),n(e[2].dims,r,"Invalid input B"),n(e[3].dims,r,"Invalid input mean"),n(e[4].dims,r,"Invalid input var")}else n(e[1].dims,[1],"Invalid input scale"),n(e[2].dims,[1],"Invalid input B"),n(e[3].dims,[1],"Invalid input mean"),n(e[4].dims,[1],"Invalid input var")},Xu=(e,t)=>{let{epsilon:n,spatial:r,format:i}=t,a=e[0].dims,s=r?ke(a[a.length-1]):1,u=i==="NHWC"&&a.length>1?s:1,l=M.size(a)/s,c=r,f=c?a.length:a,p=R("x",e[0].dataType,e[0].dims,s),g=R("scale",e[1].dataType,e[1].dims,u),_=R("bias",e[2].dataType,e[2].dims,u),y=R("inputMean",e[3].dataType,e[3].dims,u),w=R("inputVar",e[4].dataType,e[4].dims,u),k=F("y",e[0].dataType,f,s),x=()=>{let T="";if(r)T=`let cOffset = ${a.length===1?"0u":i==="NHWC"?`outputIndices[${a.length-1}] / ${s}`:"outputIndices[1]"};`;else if(i==="NCHW")T=`
            ${k.indicesSet("outputIndices","0","0")}
            let cOffset = ${k.indicesToOffset("outputIndices")};`;else{T=`var cIndices = ${g.type.indices}(0);
                       cIndices[0] = outputIndices[${a.length-1}];`;for(let S=1;S<g.rank;S++)T+=`cIndices[${S}] = outputIndices[${S}];`;T+=`let cOffset = ${g.indicesToOffset("cIndices")};`}return T},b=T=>`
  const epsilon = ${n};
  ${T.registerUniform("outputSize","u32").declareVariables(p,g,_,y,w,k)}
  ${T.mainStart()}
  ${T.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
    var outputIndices = ${k.offsetToIndices(`global_idx * ${s}`)};
    ${x()}
    let scale = ${g.getByOffset("cOffset")};
    let bias = ${_.getByOffset("cOffset")};
    let inputMean = ${y.getByOffset("cOffset")};
    let inputVar = ${w.getByOffset("cOffset")};
    let x = ${p.getByOffset("global_idx")};
    let value = (x - inputMean) * inverseSqrt(inputVar + epsilon) * scale + bias;
    ${k.setByOffset("global_idx","value")}
  }`;return{name:"BatchNormalization",shaderCache:{hint:`${t.epsilon}_${t.format}_${r}_${s}`,inputDependencies:c?["rank","type","type","type","type"]:void 0},getShaderSource:b,getRunData:()=>({outputs:[{dims:e[0].dims,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:c?[{type:12,data:l},...X(a)]:[{type:12,data:l}]})}},Yu=e=>fe(e),Bp=(e,t)=>{let{inputs:n,outputCount:r}=e,i=Yu({...t,outputCount:r});if(we.webgpu.validateInputContent&&Ku(n,i),t.trainingMode)throw new Error("BatchNormalization trainingMode is not supported yet.");e.compute(Xu(n,i))}}),Zu,Qu,Np,Oy=U(()=>{"use strict";ne(),re(),Zu=e=>{if(e[0].dims.length!==3)throw new Error("input should have 3 dimensions");if(![320,640,1280].includes(e[0].dims[2]))throw new Error("number of channels should be 320, 640 or 1280");if(e[1].dims.length!==1)throw new Error("bias is expected to have 1 dimensions");if(e[0].dims[2]!==e[1].dims[0])throw new Error("last dimension of input and bias are not the same")},Qu=e=>{let t=e[0].dims,n=e[0].dims[2],r=M.size(t)/4,i=e[0].dataType,a=R("input",i,t,4),s=R("bias",i,[n],4),u=R("residual",i,t,4),l=F("output",i,t,4);return{name:"BiasAdd",getRunData:()=>({outputs:[{dims:t,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(r/64)}}),getShaderSource:c=>`
  const channels = ${n}u / 4;
  ${c.declareVariables(a,s,u,l)}

  ${c.mainStart()}
    ${c.guardAgainstOutOfBoundsWorkgroupSizes(r)}
    let value = ${a.getByOffset("global_idx")}
      + ${s.getByOffset("global_idx % channels")} + ${u.getByOffset("global_idx")};
    ${l.setByOffset("global_idx","value")}
  }`}},Np=e=>{Zu(e.inputs),e.compute(Qu(e.inputs))}}),Ju,pe,Dp,Up,Pp,Lp,qp,Wp,Gp,Fp,Vp,el,Hp,jp,Kp,Xp,yn,Yp,Qn,Zp,Qp,Jp,ef,tf,nf,rf,af,sf,of,uf,lf,df,cf,pf,ff,hf,ui,mf,Ki,Xi,gf,yf,_f,tl,nl,bf,ba=U(()=>{"use strict";J(),ne(),Se(),re(),Ju=(e,t,n,r,i,a,s)=>{let u=Math.ceil(t/4),l="";typeof i=="string"?l=`${i}(a)`:l=i("a");let c=R("inputData",n,[u],4),f=F("outputData",r,[u],4),p=[{name:"vec_size",type:"u32"}];return s&&p.push(...s),`
      ${e.registerUniforms(p).declareVariables(c,f)}

  ${a??""}

  ${e.mainStart()}
    ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}

    let a = ${c.getByOffset("global_idx")};
    ${f.setByOffset("global_idx",l)}
  }`},pe=(e,t,n,r,i,a=e.dataType,s,u)=>{let l=[{type:12,data:Math.ceil(M.size(e.dims)/4)}];return s&&l.push(...s),{name:t,shaderCache:{hint:i,inputDependencies:["type"]},getShaderSource:c=>Ju(c,M.size(e.dims),e.dataType,a,n,r,u),getRunData:c=>({outputs:[{dims:e.dims,dataType:a}],dispatchGroup:{x:Math.ceil(M.size(c[0].dims)/64/4)},programUniforms:l})}},Dp=e=>{e.compute(pe(e.inputs[0],"Abs","abs"))},Up=e=>{e.compute(pe(e.inputs[0],"Acos","acos"))},Pp=e=>{e.compute(pe(e.inputs[0],"Acosh","acosh"))},Lp=e=>{e.compute(pe(e.inputs[0],"Asin","asin"))},qp=e=>{e.compute(pe(e.inputs[0],"Asinh","asinh"))},Wp=e=>{e.compute(pe(e.inputs[0],"Atan","atan"))},Gp=e=>{e.compute(pe(e.inputs[0],"Atanh","atanh"))},Fp=e=>fe(e),Vp=(e,t)=>{let n;switch(t.to){case 10:n="vec4<f16>";break;case 1:n="vec4<f32>";break;case 12:n="vec4<u32>";break;case 6:n="vec4<i32>";break;case 9:n="vec4<bool>";break;default:throw new RangeError(`not supported type (specified in attribute 'to' from 'Cast' operator): ${t.to}`)}e.compute(pe(e.inputs[0],"Cast",n,void 0,t.cacheKey,t.to))},el=e=>{let t,n,r=e.length>=2&&e[1].data!==0,i=e.length>=3&&e[2].data!==0;switch(e[0].dataType){case 1:t=r?e[1].getFloat32Array()[0]:-34028234663852886e22,n=i?e[2].getFloat32Array()[0]:34028234663852886e22;break;case 10:t=r?e[1].getUint16Array()[0]:64511,n=i?e[2].getUint16Array()[0]:31743;break;default:throw new Error("Unsupport data type")}return fe({min:t,max:n})},Hp=(e,t)=>{let n=t||el(e.inputs),r=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"Clip",i=>`clamp(${i}, vec4<${r}>(uniforms.min), vec4<${r}>(uniforms.max))`,void 0,n.cacheKey,void 0,[{type:e.inputs[0].dataType,data:n.min},{type:e.inputs[0].dataType,data:n.max}],[{name:"min",type:r},{name:"max",type:r}]),{inputs:[0]})},jp=e=>{e.compute(pe(e.inputs[0],"Ceil","ceil"))},Kp=e=>{e.compute(pe(e.inputs[0],"Cos","cos"))},Xp=e=>{e.compute(pe(e.inputs[0],"Cosh","cosh"))},yn=e=>fe(e),Yp=(e,t)=>{let n=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"Elu",r=>`elu_vf32(${r})`,`
  const elu_alpha_ = ${n}(${t.alpha});

  fn elu_f32(a: ${n}) -> ${n} {
  return select((exp(a) - 1.0) * elu_alpha_, a, a >= 0.0);
  }

  fn elu_vf32(v: vec4<${n}>) -> vec4<${n}> {
  return vec4(elu_f32(v.x), elu_f32(v.y), elu_f32(v.z), elu_f32(v.w));
  }`,t.cacheKey))},Qn=(e="f32")=>`
const r0: ${e} = 0.3275911;
const r1: ${e} = 0.254829592;
const r2: ${e} = -0.284496736;
const r3: ${e} = 1.421413741;
const r4: ${e} = -1.453152027;
const r5: ${e} = 1.061405429;

fn erf_vf32(v: vec4<${e}>) -> vec4<${e}> {
  let absv = abs(v);
  let x = 1.0 / (1.0 + r0 * absv);
  return sign(v) * (1.0 - ((((r5 * x + r4) * x + r3) * x + r2) * x + r1) * x * exp(-absv * absv));
}`,Zp=e=>{let t=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"Erf",n=>`erf_vf32(${n})`,Qn(t)))},Qp=e=>{e.compute(pe(e.inputs[0],"Exp","exp"))},Jp=e=>{e.compute(pe(e.inputs[0],"Floor","floor"))},ef=e=>{let t=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"Gelu",n=>`0.5 * ${n} * (1.0 + erf_vf32(${n} * 0.7071067811865475))`,Qn(t)))},tf=(e,t)=>{let n=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"LeakyRelu",r=>`select(leaky_relu_alpha_ * ${r}, ${r}, ${r} >= vec4<${n}>(0.0))`,`const leaky_relu_alpha_ = ${n}(${t.alpha});`,t.cacheKey))},nf=e=>{e.compute(pe(e.inputs[0],"Not",t=>`!${t}`))},rf=e=>{e.compute(pe(e.inputs[0],"Neg",t=>`-${t}`))},af=e=>{e.compute(pe(e.inputs[0],"Reciprocal",t=>`1.0/${t}`))},sf=e=>{let t=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"Relu",n=>`select(vec4<${t}>(0.0), ${n}, ${n} > vec4<${t}>(0.0))`))},of=e=>{e.compute(pe(e.inputs[0],"Sigmoid",t=>`(1.0 / (1.0 + exp(-${t})))`))},uf=e=>fe(e),lf=(e,t)=>{let n=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"HardSigmoid",r=>`max(vec4<${n}>(0.0), min(vec4<${n}>(1.0), ${t.alpha} * ${r} + vec4<${n}>(${t.beta})))`,void 0,t.cacheKey))},df=e=>{let t=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"HardSwish",n=>`${n} * max(vec4<${t}>(0.0), min(vec4<${t}>(1.0), vec4<${t}>(${t}(1.0 / 6.0)) * ${n} + vec4<${t}>(0.5)))`))},cf=e=>{e.compute(pe(e.inputs[0],"Sin","sin"))},pf=e=>{e.compute(pe(e.inputs[0],"Sinh","sinh"))},ff=e=>{e.compute(pe(e.inputs[0],"Sqrt","sqrt"))},hf=e=>{e.compute(pe(e.inputs[0],"Tan","tan"))},ui=e=>`sign(${e}) * (1 - exp(-2 * abs(${e}))) / (1 + exp(-2 * abs(${e})))`,mf=e=>{e.compute(pe(e.inputs[0],"Tanh",ui))},Ki=(e="f32")=>`
const fast_gelu_a: ${e} = 0.5;
const fast_gelu_b: ${e} = 0.7978845608028654;
const fast_gelu_c: ${e} = 0.035677408136300125;

fn tanh_v(v: vec4<${e}>) -> vec4<${e}> {
  return ${ui("v")};
}
`,Xi=e=>`(fast_gelu_a + fast_gelu_a * tanh_v(${e} * (fast_gelu_c * ${e} * ${e} + fast_gelu_b))) * ${e}`,gf=e=>{let t=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"FastGelu",Xi,Ki(t),void 0,e.inputs[0].dataType))},yf=(e,t)=>{let n=Ie(e.inputs[0].dataType);return e.compute(pe(e.inputs[0],"ThresholdedRelu",r=>`select(vec4<${n}>(0.0), ${r}, ${r} > thresholded_relu_alpha_)`,`const thresholded_relu_alpha_ = vec4<${n}>(${t.alpha});`,t.cacheKey)),0},_f=e=>{e.compute(pe(e.inputs[0],"Log","log"))},tl=(e,t)=>`
const alpha = vec4<${e}>(${t});
const one = ${e}(1.0);
const zero = ${e}(0.0);

fn quick_gelu_impl(x: vec4<${e}>) -> vec4<${e}> {
  let v = x *alpha;
  var x1 : vec4<${e}>;
  for (var i = 0; i < 4; i = i + 1) {
    if (v[i] >= zero) {
      x1[i] = one / (one + exp(-v[i]));
    } else {
      x1[i] = one - one / (one + exp(v[i]));
    }
  }
  return x * x1;
}
`,nl=e=>`quick_gelu_impl(${e})`,bf=(e,t)=>{let n=Ie(e.inputs[0].dataType);e.compute(pe(e.inputs[0],"QuickGelu",nl,tl(n,t.alpha),t.cacheKey,e.inputs[0].dataType))}}),rl,il,wf,My=U(()=>{"use strict";ne(),re(),ba(),rl=e=>{if(e[0].dims.length!==3)throw new Error("input should have 3 dimensions");if(![2560,5120,10240].includes(e[0].dims[2]))throw new Error("hidden state should be 2560, 5120 or 10240");if(e[1].dims.length!==1)throw new Error("bias is expected to have 1 dimensions");if(e[0].dims[2]!==e[1].dims[0])throw new Error("last dimension of input and bias are not the same")},il=e=>{let t=e[0].dims.slice();t[2]=t[2]/2;let n=R("input",e[0].dataType,e[0].dims,4),r=R("bias",e[0].dataType,[e[0].dims[2]],4),i=F("output",e[0].dataType,t,4),a=M.size(t)/4,s=Ee(e[0].dataType);return{name:"BiasSplitGelu",getRunData:()=>({outputs:[{dims:t,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(a/64)}}),getShaderSource:u=>`
  const M_SQRT2 = sqrt(2.0);
  const halfChannels = ${e[0].dims[2]/4/2}u;

  ${u.declareVariables(n,r,i)}

  ${Qn(s)}

  ${u.mainStart()}
    ${u.guardAgainstOutOfBoundsWorkgroupSizes(a)}
    let biasIdx = global_idx % halfChannels;
    let batchIndex = global_idx / halfChannels;
    let inputOffset = biasIdx + batchIndex * halfChannels * 2;
    let valueLeft = input[inputOffset] + bias[biasIdx];
    let valueRight = input[inputOffset + halfChannels] + bias[biasIdx + halfChannels];
    let geluRight = valueRight * 0.5 * (erf_vf32(valueRight / M_SQRT2) + 1);

    ${i.setByOffset("global_idx","valueLeft * geluRight")}
  }`}},wf=e=>{rl(e.inputs),e.compute(il(e.inputs))}}),al,sl,je,$f,xf,vf,kf,Sf,Tf,If,Ef,Af,Cf,Ry=U(()=>{"use strict";J(),ne(),re(),al=(e,t,n,r,i,a,s,u,l,c,f,p)=>{let g,_;typeof u=="string"?g=_=(b,T)=>`${u}((${b}),(${T}))`:typeof u=="function"?g=_=u:(g=u.scalar,_=u.vector);let y=F("outputData",f,r.length,4),w=R("aData",l,t.length,4),k=R("bData",c,n.length,4),x;if(i)if(a){let b=M.size(t)===1,T=M.size(n)===1,S=t.length>0&&t[t.length-1]%4===0,E=n.length>0&&n[n.length-1]%4===0;b||T?x=y.setByOffset("global_idx",_(b?`${w.type.value}(${w.getByOffset("0")}.x)`:w.getByOffset("global_idx"),T?`${k.type.value}(${k.getByOffset("0")}.x)`:k.getByOffset("global_idx"))):x=`
            let outputIndices = ${y.offsetToIndices("global_idx * 4u")};
            let offsetA = ${w.broadcastedIndicesToOffset("outputIndices",y)};
            let offsetB = ${k.broadcastedIndicesToOffset("outputIndices",y)};
            ${y.setByOffset("global_idx",_(s||S?w.getByOffset("offsetA / 4u"):`${w.type.value}(${w.getByOffset("offsetA / 4u")}[offsetA % 4u])`,s||E?k.getByOffset("offsetB / 4u"):`${k.type.value}(${k.getByOffset("offsetB / 4u")}[offsetB % 4u])`))}
          `}else x=y.setByOffset("global_idx",_(w.getByOffset("global_idx"),k.getByOffset("global_idx")));else{if(!a)throw new Error("no necessary to use scalar implementation for element-wise binary op implementation.");let b=(T,S,E="")=>{let A=`aData[indexA${S}][componentA${S}]`,z=`bData[indexB${S}][componentB${S}]`;return`
            let outputIndices${S} = ${y.offsetToIndices(`global_idx * 4u + ${S}u`)};
            let offsetA${S} = ${w.broadcastedIndicesToOffset(`outputIndices${S}`,y)};
            let offsetB${S} = ${k.broadcastedIndicesToOffset(`outputIndices${S}`,y)};
            let indexA${S} = offsetA${S} / 4u;
            let indexB${S} = offsetB${S} / 4u;
            let componentA${S} = offsetA${S} % 4u;
            let componentB${S} = offsetB${S} % 4u;
            ${T}[${S}] = ${E}(${g(A,z)});
          `};f===9?x=`
            var data = vec4<u32>(0);
            ${b("data",0,"u32")}
            ${b("data",1,"u32")}
            ${b("data",2,"u32")}
            ${b("data",3,"u32")}
            outputData[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));`:x=`
            ${b("outputData[global_idx]",0)}
            ${b("outputData[global_idx]",1)}
            ${b("outputData[global_idx]",2)}
            ${b("outputData[global_idx]",3)}
          `}return`
        ${e.registerUniform("vec_size","u32").declareVariables(w,k,y)}

        ${p??""}

        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${x}
      }`},sl=(e,t,n,r,i,a,s=n.dataType)=>{let u=n.dims.map(Number),l=r.dims.map(Number),c=!M.areEqual(u,l),f=u,p=M.size(u),g=!1,_=!1,y=[c];if(c){let w=Xt.calcShape(u,l,!1);if(!w)throw new Error("Can't perform binary op on the given tensors");f=w.slice(),p=M.size(f);let k=M.size(u)===1,x=M.size(l)===1,b=u.length>0&&u[u.length-1]%4===0,T=l.length>0&&l[l.length-1]%4===0;y.push(k),y.push(x),y.push(b),y.push(T);let S=1;for(let E=1;E<f.length;E++){let A=u[u.length-E],z=l[l.length-E];if(A===z)S*=A;else break}S%4===0?(_=!0,g=!0):(k||x||b||T)&&(g=!0)}else g=!0;return y.push(g),{name:e,shaderCache:{hint:t+y.map(w=>w.toString()).join("_"),inputDependencies:["rank","rank"]},getShaderSource:w=>al(w,u,l,f,g,c,_,i,n.dataType,r.dataType,s,a),getRunData:()=>({outputs:[{dims:f,dataType:s}],dispatchGroup:{x:Math.ceil(p/64/4)},programUniforms:[{type:12,data:Math.ceil(M.size(f)/4)},...X(u,l,f)]})}},je=(e,t,n,r,i,a)=>{e.compute(sl(t,i??"",e.inputs[0],e.inputs[1],n,r,a))},$f=e=>{je(e,"Add",(t,n)=>`${t}+${n}`)},xf=e=>{je(e,"Div",(t,n)=>`${t}/${n}`)},vf=e=>{je(e,"Equal",{scalar:(t,n)=>`u32(${t}==${n})`,vector:(t,n)=>`vec4<u32>(${t}==${n})`},void 0,void 0,9)},kf=e=>{je(e,"Mul",(t,n)=>`${t}*${n}`)},Sf=e=>{let t=R("input",e.inputs[0].dataType,e.inputs[0].dims).type.value;je(e,"Pow",{scalar:(n,r)=>`pow_custom(${n},${r})`,vector:(n,r)=>`pow_vector_custom(${n},${r})`},`
    fn pow_custom(a : ${t}, b : ${t}) -> ${t} {
      if (b == ${t}(0.0)) {
        return ${t}(1.0);
      } else if (a < ${t}(0.0) && f32(b) != floor(f32(b))) {
        return ${t}(pow(f32(a), f32(b))); // NaN
      }
      return select(sign(a), ${t}(1.0), round(f32(abs(b) % ${t}(2.0))) != 1.0) * ${t}(${t==="i32"?"round":""}(pow(f32(abs(a)), f32(b))));
    }
    fn pow_vector_custom(a : vec4<${t}>, b : vec4<${t}>) -> vec4<${t}> {
      // TODO: implement vectorized pow
      return vec4<${t}>(pow_custom(a.x, b.x), pow_custom(a.y, b.y), pow_custom(a.z, b.z), pow_custom(a.w, b.w));
    }
      `)},Tf=e=>{je(e,"Sub",(t,n)=>`${t}-${n}`)},If=e=>{je(e,"Greater",{scalar:(t,n)=>`u32(${t}>${n})`,vector:(t,n)=>`vec4<u32>(${t}>${n})`},void 0,void 0,9)},Ef=e=>{je(e,"Less",{scalar:(t,n)=>`u32(${t}<${n})`,vector:(t,n)=>`vec4<u32>(${t}<${n})`},void 0,void 0,9)},Af=e=>{je(e,"GreaterOrEqual",{scalar:(t,n)=>`u32(${t}>=${n})`,vector:(t,n)=>`vec4<u32>(${t}>=${n})`},void 0,void 0,9)},Cf=e=>{je(e,"LessOrEqual",{scalar:(t,n)=>`u32(${t}<=${n})`,vector:(t,n)=>`vec4<u32>(${t}<=${n})`},void 0,void 0,9)}}),ol,ul,ll,dl,zf,Of,By=U(()=>{"use strict";J(),ne(),Se(),re(),ol=(e,t)=>{if(!e||e.length<1)throw new Error("too few inputs");let n=0,r=e[n],i=r.dataType,a=r.dims.length;e.forEach((s,u)=>{if(u!==n){if(s.dataType!==i)throw new Error("input tensors should be one type");if(s.dims.length!==a)throw new Error("input tensors should have the same shape");s.dims.forEach((l,c)=>{if(c!==t&&l!==r.dims[c])throw new Error("non concat dimensions must match")})}})},ul=(e,t)=>`
  fn calculateInputIndex(index: u32) -> u32 {
    let sizeInConcatAxis = array<u32, ${e}u>(${t});
    for (var i: u32 = 0u; i < ${e}; i += 1u ) {
      if (index < sizeInConcatAxis[i]) {
        return i;
      }
    }
    return ${e}u;
  }`,ll=(e,t)=>{let n=e.length,r=[];for(let i=0;i<n;++i){let a=t.setByOffset("global_idx",e[i].getByIndices("indices"));n===1?r.push(a):i===0?r.push(`if (inputIndex == ${i}u) { ${a} }`):i===n-1?r.push(`else { ${a} }`):r.push(`else if (inputIndex == ${i}) { ${a} }`)}return r.join(`
`)},dl=(e,t,n,r)=>{let i=M.size(n),a=new Array(e.length),s=new Array(e.length),u=0,l=[],c=[],f=[{type:12,data:i}];for(let w=0;w<e.length;++w)u+=e[w].dims[t],a[w]=u,c.push(e[w].dims.length),s[w]=R(`input${w}`,r,c[w]),l.push("rank"),f.push({type:12,data:a[w]});for(let w=0;w<e.length;++w)f.push(...X(e[w].dims));f.push(...X(n));let p=F("output",r,n.length),g=p.indicesGet("indices",t),_=Array.from(Array(a.length).keys()).map(w=>`uniforms.sizeInConcatAxis${w}`).join(","),y=w=>`

  ${(()=>{w.registerUniform("outputSize","u32");for(let k=0;k<e.length;k++)w.registerUniform(`sizeInConcatAxis${k}`,"u32");return w.declareVariables(...s,p)})()}

  ${ul(a.length,_)}

  ${w.mainStart()}
    ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

    var indices = ${p.offsetToIndices("global_idx")};

    let inputIndex = calculateInputIndex(${g});
    if (inputIndex != 0u) {
      let sizeInConcatAxis = array<u32, ${a.length}u>(${_});
      ${g} -= sizeInConcatAxis[inputIndex - 1u];
    }

    ${ll(s,p)}
  }`;return{name:"Concat",shaderCache:{hint:`${t}`,inputDependencies:l},getRunData:()=>({outputs:[{dims:n,dataType:r}],dispatchGroup:{x:Math.ceil(i/64)},programUniforms:f}),getShaderSource:y}},zf=(e,t)=>{let n=e.inputs,r=n[0].dims,i=M.normalizeAxis(t.axis,r.length);ol(n,i);let a=r.slice();a[i]=n.reduce((u,l)=>u+(l.dims.length>i?l.dims[i]:0),0);let s=n.filter(u=>M.size(u.dims)>0);e.compute(dl(s,i,a,n[0].dataType),{inputs:s})},Of=e=>fe({axis:e.axis})}),Ut,Pt,Lt,wa,Wt=U(()=>{"use strict";J(),ne(),Ut=(e,t,n="f32")=>{switch(e.activation){case"Relu":return`value = max(value, ${t}(0.0));`;case"Sigmoid":return`value = (${t}(1.0) / (${t}(1.0) + exp(-value)));`;case"Clip":return`value = clamp(value, ${t}(${n}(uniforms.clip_min)), ${t}(${n}(uniforms.clip_max)));`;case"HardSigmoid":return`value = max(${t}(0.0), min(${t}(1.0), ${n}(uniforms.alpha) * value + ${n}(uniforms.beta)));`;case"LeakyRelu":return`value = select(${n}(uniforms.alpha) * value, value, value >= ${t}(0.0));`;case"Tanh":return`let e2x = exp(-2.0 * abs(value));
              value = sign(value) * (1.0 - e2x) / (1.0 + e2x);
        `;case"":return"";default:throw new Error(`Unsupported activation ${e.activation}`)}},Pt=(e,t)=>{e.activation==="Clip"?t.push({type:1,data:e.clipMax},{type:1,data:e.clipMin}):e.activation==="HardSigmoid"?t.push({type:1,data:e.alpha},{type:1,data:e.beta}):e.activation==="LeakyRelu"&&t.push({type:1,data:e.alpha})},Lt=(e,t)=>{e.activation==="Clip"?t.push({name:"clip_max",type:"f32"},{name:"clip_min",type:"f32"}):e.activation==="HardSigmoid"?t.push({name:"alpha",type:"f32"},{name:"beta",type:"f32"}):e.activation==="LeakyRelu"&&t.push({name:"alpha",type:"f32"})},wa=e=>{let t=e?.activation||"";if(t==="HardSigmoid"){let[n,r]=e?.activation_params||[.2,.5];return{activation:t,alpha:n,beta:r}}else if(t==="Clip"){let[n,r]=e?.activation_params||[np,rp];return{activation:t,clipMax:r,clipMin:n}}else if(t==="LeakyRelu"){let[n]=e?.activation_params||[.01];return{activation:t,alpha:n}}return{activation:t}}}),ze,Mf,$a=U(()=>{"use strict";ze=(e,t)=>{switch(e){case 1:return t;case 2:return`vec2<${t}>`;case 3:return`vec3<${t}>`;case 4:return`vec4<${t}>`;default:throw new Error(`${e}-component is not supported.`)}},Mf=e=>`
      ${e?"value = value + getBiasByOutputCoords(coords);":""}
      `}),Rf,Ny=U(()=>{"use strict";Rf=e=>`
fn getIndexFromCoords4D(coords : vec4<i32>, shape : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
      shape.y * shape.z * shape.w, shape.z * shape.w, shape.w, 1));
}
fn getOutputIndexFromCoords(coords : vec4<i32>) -> i32 {
  return dot(coords, vec4<i32>(
    i32(${e}.x), i32(${e}.y), i32(${e}.z), 1));
}
`}),bn,xa,va=U(()=>{"use strict";J(),ne(),re(),Wt(),bn=(e,t,n,r,i)=>{let a=r-n;return`
      ${Array.from({length:n}).map((s,u)=>`
      if (${j(t.shape,u,t.rank)} != 1) {
        ${t.indicesSet(e,u,j(i,u+a,r))}
      } else {
        ${t.indicesSet(e,u,0)}
      }`).join("")}
`},xa=(e,t,n,r,i=!1,a)=>{let s=e[0].dims,u=e[1].dims,l=s[s.length-2],c=u[u.length-1],f=s[s.length-1],p=ke(c),g=ke(f),_=ke(l),y=M.size(n)/p/_,w=e.length>2,k=r?r.slice(0,-2):n.slice(0,-2),x=[M.size(k),l,c],b=[{type:12,data:y},{type:12,data:l},{type:12,data:c},{type:12,data:f}];Pt(t,b),b.push(...X(k,s,u)),w&&b.push(...X(e[2].dims)),b.push(...X(x));let T=S=>{let E=ga("batch_dims",e[0].dataType,k.length),A=R("a",e[0].dataType,s.length,g),z=R("b",e[1].dataType,u.length,p),v=F("output",e[0].dataType,x.length,p),D=Ee(v.type.tensor),q=Ut(t,v.type.value,D),Y=[A,z],W="";if(w){let O=i?p:1;Y.push(R("bias",e[2].dataType,e[2].dims.length,O)),W=`${i?`value += bias[col / ${O}];`:`value += ${v.type.value}(bias[row + i]);`}`}let H=[{name:"output_size",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"}];Lt(t,H);let oe=()=>{let O=`var a_data: ${A.type.value};`;for(let P=0;P<g;P++)O+=`
              let b_data${P} = b[(b_offset + (k + ${P}) * uniforms.N + col) / ${p}];`;for(let P=0;P<_;P++){O+=`a_data = a[(a_offset + (row + ${P}) * uniforms.K + k) / ${g}];`;for(let ee=0;ee<g;ee++)O+=`
            values[${P}] = fma(${z.type.value}(a_data${g===1?"":`[${ee}]`}), b_data${ee}, values[${P}]);
`}return O};return`
  ${S.registerUniforms(H).registerInternalVariables(E).declareVariables(...Y,v)}
  ${S.mainStart()}
    ${S.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let col = (global_idx % (uniforms.N / ${p})) * ${p};
    var index1 = global_idx / (uniforms.N / ${p});
    let stride1 = uniforms.M / ${_};
    let row = (index1 % stride1) * ${_};
    let batch = index1 / stride1;

    ${n.length===2?"":`let batch_indices = ${E.offsetToIndices("batch")};`}

    var a_indices: ${A.type.indices};
    ${bn("a_indices",A,A.rank-2,E.rank,"batch_indices")}
    ${A.indicesSet("a_indices",A.rank-2,0)}
    ${A.indicesSet("a_indices",A.rank-1,0)}
    let a_offset = ${A.indicesToOffset("a_indices")};

    var b_indices: ${z.type.indices};
    ${bn("b_indices",z,z.rank-2,E.rank,"batch_indices")}
    ${z.indicesSet("b_indices",z.rank-2,0)}
    ${z.indicesSet("b_indices",z.rank-1,0)}
    let b_offset = ${z.indicesToOffset("b_indices")};
    var values: array<${v.type.value}, ${_}>;
    for (var k: u32 = 0u; k < uniforms.K; k = k + ${g}) {
      ${oe()}
    }
    for (var i = 0u; i < ${_}u; i++) {
      var value = values[i];
      ${W}
      ${q}
      let cur_indices = ${v.type.indices}(batch, row + i, col);
      let offset = ${v.indicesToOffset("cur_indices")};
      ${v.setByOffset(`offset / ${p}`,"value")};
    }
  }
  `};return{name:"MatMulNaive",shaderCache:{hint:`${t.activation};${p};${g};${_};${i}`,inputDependencies:w?["rank","rank","rank"]:["rank","rank"]},getRunData:()=>({outputs:[{dims:a?a(n):n,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(y/64)},programUniforms:b}),getShaderSource:T}}}),cl,pl,Yi,li,fl,Zi,hl,ir,ka=U(()=>{"use strict";J(),ne(),re(),Wt(),va(),$a(),cl=(e,t)=>e?`
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          kStart + inputRow,
          globalRowStart / innerElementSize + inputCol${t?", batchIndices":""});
        `:`
        mm_Asub[inputRow][inputCol] = mm_readA(batch,
          globalRow + innerRow,
          kStart / innerElementSize + inputCol${t?", batchIndices":""});
        `,pl=(e,t)=>e?`
        let ACached0 = mm_Asub[k * innerElementSize][localRow];
        let ACached1 = mm_Asub[k * innerElementSize + 1][localRow];
        let ACached2 = mm_Asub[k * innerElementSize + 2][localRow];
        ${t===3?"":"let ACached3 = mm_Asub[k * innerElementSize + 3][localRow];"}
        for (var i = 0; i < rowPerThread; i = i + 1) {
          acc[i] = BCached0 * ACached0[i] + acc[i];
          acc[i] = BCached1 * ACached1[i] + acc[i];
          acc[i] = BCached2 * ACached2[i] + acc[i];
          ${t===3?"":"acc[i] = BCached3 * ACached3[i] + acc[i];"}
        }`:`
        for (var i = 0; i < rowPerThread; i = i + 1) {
          let ACached = mm_Asub[tileRow + i][k];
          acc[i] = BCached0 * ACached.x + acc[i];
          acc[i] = BCached1 * ACached.y + acc[i];
          acc[i] = BCached2 * ACached.z + acc[i];
          ${t===3?"":"acc[i] = BCached3 * ACached.w + acc[i];"}
        }`,Yi=(e,t,n="f32",r,i=!1,a=32,s=!1,u=32)=>{let l=t[1]*e[1],c=t[0]*e[0],f=i?l:a,p=i?a:l,g=f/t[0],_=a/t[1];if(!((i&&g===4&&e[1]===4||!i&&(g===3||g===4))&&f%t[0]===0&&a%t[1]===0&&e[0]===4))throw new Error(`If transposeA ${i} is true, innerElementSize ${g} and workPerThread[1] ${e[1]} must be 4.
      Otherwise, innerElementSize ${g} must be 3 or 4.
  tileAWidth ${f} must be divisible by workgroupSize[0]${t[0]}. tileInner ${a} must be divisible by workgroupSize[1] ${t[1]}. colPerThread ${e[0]} must be 4.`);return`
var<workgroup> mm_Asub: array<array<vec${g}<${n}>, ${f/g}>, ${p}>;
var<workgroup> mm_Bsub: array<array<vec4<${n}>, ${c/e[0]}>, ${a}>;

const rowPerThread = ${e[1]};
const colPerThread = ${e[0]};
const innerElementSize = ${g};
const tileInner = ${a};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
  let localRow = i32(localId.y);
  let tileRow = localRow * rowPerThread;
  let tileCol = i32(localId.x);

  let globalRow =i32(globalId.y) * rowPerThread;
  let globalCol = i32(globalId.x);
  let batch = ${s?"0":"i32(globalId.z)"};
  ${r?`let batchIndices = ${r.offsetToIndices("u32(batch)")};`:""}
  let globalRowStart = i32(workgroupId.y) * ${l};

  let num_tiles = ${s?`${Math.ceil(u/a)}`:"(uniforms.dim_inner - 1) / tileInner + 1"};
  var kStart = ${s?`i32(globalId.z) * ${u}`:"0"};

  var acc: array<vec4<${n}>, rowPerThread>;

  // Loop over shared dimension.
  let tileRowB = localRow * ${_};
  for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let inputRow = tileRow + innerRow;
          let inputCol = tileCol;
          ${cl(i,r)}
      }

      // Load one tile of B into local memory.
      for (var innerRow = 0; innerRow < ${_}; innerRow = innerRow + 1) {
          let inputRow = tileRowB + innerRow;
          let inputCol = tileCol;
          mm_Bsub[inputRow][inputCol] = mm_readB(batch, kStart + inputRow, globalCol${r?", batchIndices":""});
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      for (var k = 0; k < tileInner / innerElementSize; k = k + 1) {
          let BCached0 = mm_Bsub[k * innerElementSize][tileCol];
          let BCached1 = mm_Bsub[k * innerElementSize + 1][tileCol];
          let BCached2 = mm_Bsub[k * innerElementSize + 2][tileCol];
          ${g===3?"":"let BCached3 = mm_Bsub[k * innerElementSize + 3][tileCol];"}

          ${pl(i,g)}
      }

      workgroupBarrier();
  }

  for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      mm_write(batch, globalRow + innerRow, globalCol, acc[innerRow]);
  }
}`},li=(e,t)=>e?`
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              kStart + inputRow,
              globalRowStart + inputCol${t?", batchIndices":""});
            `:`
            mm_Asub[inputRow][inputCol] = mm_readA(batch,
              globalRowStart + inputRow,
              kStart + inputCol${t?", batchIndices":""});
            `,fl=e=>e?"let ACached = mm_Asub[k][tileRow + innerRow];":"let ACached = mm_Asub[tileRow + innerRow][k];",Zi=(e,t,n="f32",r,i=!1,a=32,s=!1,u=32,l=!1)=>{let c=e[1]*t[1],f=e[0]*t[0],p=i?c:a,g=i?a:c;if(!(g%t[1]===0&&p%t[0]===0&&a%t[1]===0))throw new Error(`tileAHight ${g} must be divisible by workgroupSize[1]${t[1]}, tileAWidth ${p} must be divisible by workgroupSize[0]${t[0]}, tileInner ${a} must be divisible by workgroupSize[1]${t[1]}`);let _=g/t[1],y=p/t[0],w=a/t[1],k=l?`
    let localRow = i32(localId.y);
    let localCol = i32(localId.x);
    let globalRowStart = i32(workgroupId.y) * ${c};
    let globalColStart = i32(workgroupId.x) * ${f};

    // Loop over shared dimension.
    for (var t = 0; t < num_tiles; t = t + 1) {
      // Load one tile of A into local memory.
      for (var inputRow = localRow; inputRow < ${g}; inputRow = inputRow + ${t[1]}) {
        for (var inputCol = localCol; inputCol < ${p}; inputCol = inputCol + ${t[0]}) {
          ${li(i,r)}
        }
      }
      // Load one tile of B into local memory.
      for (var inputRow = localRow; inputRow < ${a}; inputRow = inputRow + ${t[1]}) {
            for (var inputCol = localCol; inputCol < ${f}; inputCol = inputCol + ${t[0]}) {
          mm_Bsub[inputRow][inputCol] = mm_readB(batch,
            kStart + inputRow,
            globalColStart + inputCol${r?", batchIndices":""});
        }
      }
      kStart = kStart + tileInner;
      workgroupBarrier();

      // Compute acc values for a single thread.
      var BCached : array<${n}, colPerThread>;
      for (var k = 0; k < tileInner; k = k + 1) {
        for (var inner = 0; inner < colPerThread; inner = inner + 1) {
          BCached[inner] = mm_Bsub[k][localCol + inner * ${t[0]}];
        }
        for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
          let ACached = ${i?`mm_Asub[k][localRow + innerRow * ${t[1]}];`:`mm_Asub[localRow + innerRow * ${t[1]}][k];`}
          for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
            acc[innerRow][innerCol] = acc[innerRow][innerCol] +
                ACached * BCached[innerCol];
          }
        }
      }
      workgroupBarrier();
    }
    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      let gRow = globalRowStart + localRow + innerRow * ${t[1]};
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        let gCol = globalColStart + localCol + innerCol * ${t[0]};
        mm_write(batch, gRow, gCol, acc[innerRow][innerCol]);
      }
    }
    `:`
let tileRow = i32(localId.y) * rowPerThread;
let tileCol = i32(localId.x) * colPerThread;

let globalRow = i32(globalId.y) * rowPerThread;
let globalCol = i32(globalId.x) * colPerThread;
let globalRowStart = i32(workgroupId.y) * ${c};

let tileRowA = i32(localId.y) * ${_};
let tileColA = i32(localId.x) * ${y};
let tileRowB = i32(localId.y) * ${w};
// Loop over shared dimension.
for (var t = 0; t < num_tiles; t = t + 1) {
  // Load one tile of A into local memory.
  for (var innerRow = 0; innerRow < ${_}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < ${y}; innerCol = innerCol + 1) {
      let inputRow = tileRowA + innerRow;
      let inputCol = tileColA + innerCol;
      ${li(i,r)}
    }
  }

  // Load one tile of B into local memory.
  for (var innerRow = 0; innerRow < ${w}; innerRow = innerRow + 1) {
    for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
      let inputRow = tileRowB + innerRow;
      let inputCol = tileCol + innerCol;
      mm_Bsub[inputRow][inputCol] = mm_readB(batch,
        kStart + inputRow,
        globalCol + innerCol${r?", batchIndices":""});
    }
  }
  kStart = kStart + tileInner;
  workgroupBarrier();

  // Compute acc values for a single thread.
  var BCached : array<${n}, colPerThread>;
  for (var k = 0; k < tileInner; k = k + 1) {
    for (var inner = 0; inner < colPerThread; inner = inner + 1) {
      BCached[inner] = mm_Bsub[k][tileCol + inner];
    }

    for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
      ${fl(i)}
      for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
        acc[innerRow][innerCol] = acc[innerRow][innerCol] + ACached * BCached[innerCol];
      }
    }
  }

  workgroupBarrier();
}

for (var innerRow = 0; innerRow < rowPerThread; innerRow = innerRow + 1) {
  for (var innerCol = 0; innerCol < colPerThread; innerCol = innerCol + 1) {
    mm_write(batch, globalRow + innerRow, globalCol + innerCol,
        acc[innerRow][innerCol]);
  }
}
`;return`
  var<workgroup> mm_Asub : array<array<${n}, ${p}>, ${g}>;
  var<workgroup> mm_Bsub : array<array<${n}, ${f}>, ${a}>;
  const rowPerThread = ${e[1]};
  const colPerThread = ${e[0]};
  const tileInner = ${a};

@compute @workgroup_size(${t[0]}, ${t[1]}, ${t[2]})
fn main(@builtin(local_invocation_id) localId : vec3<u32>,
        @builtin(global_invocation_id) globalId : vec3<u32>,
        @builtin(workgroup_id) workgroupId : vec3<u32>) {
    let batch = ${s?"0":"i32(globalId.z)"};
    ${r?`let batchIndices = ${r.offsetToIndices("u32(batch)")};`:""}
    let num_tiles = ${s?`${Math.ceil(u/a)}`:"(uniforms.dim_inner - 1) / tileInner + 1"};
    var kStart = ${s?`i32(globalId.z) * ${u}`:"0"};

    var acc : array<array<${n}, colPerThread>, rowPerThread>;
    ${k}
  }
`},hl=(e,t,n,r,i=!1)=>{let[a,s,u,l]=r,c=Ee(r[0].type.tensor);return`
    fn mm_readA(batch: i32, row: i32, colIn: i32, batchIndices: ${a.type.indices}) -> ${ze(e,c)} {
      var value = ${ze(e,c)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_a_outer && col < uniforms.dim_inner)
      {
        var aIndices: ${s.type.indices};
        ${bn("aIndices",s,s.rank-2,a.rank,"batchIndices")}
        ${s.indicesSet("aIndices",s.rank-2,"u32(row)")}
        ${s.indicesSet("aIndices",s.rank-1,"u32(colIn)")}
        value = ${s.getByIndices("aIndices")};
      }
      return value;
    }

    fn mm_readB(batch: i32, row: i32, colIn: i32, batchIndices: ${a.type.indices}) -> ${ze(e,c)} {
      var value = ${ze(e,c)}(0.0);
      let col = colIn * ${e};
      if(row < uniforms.dim_inner && col < uniforms.dim_b_outer)
      {
        var bIndices: ${u.type.indices};
        ${bn("bIndices",u,u.rank-2,a.rank,"batchIndices")}
        ${u.indicesSet("bIndices",u.rank-2,"u32(row)")}
        ${u.indicesSet("bIndices",u.rank-1,"u32(colIn)")}
        value = ${u.getByIndices("bIndices")};
      }
      return value;
    }

    fn mm_write(batch: i32, row: i32, colIn: i32, valueIn: ${ze(e,c)}) {
      let col = colIn * ${e};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer) {
        var value = valueIn;
        let coords = vec3<i32>(batch, row, colIn);
        ${t?`value = value + ${i?"bias[colIn]":`${ze(e,c)}(bias[row])`};`:""}
        ${n}
        ${l.setByIndices("vec3<u32>(coords)","value")}
      }
    }
    `},ir=(e,t,n,r,i=!1,a)=>{let s=e[0].dims,u=e[1].dims,l=s.slice(0,-2),c=u.slice(0,-2),f=r?r.slice(0,-2):n.slice(0,-2),p=M.size(f),g=s[s.length-2],_=s[s.length-1],y=u[u.length-1],w=_%4===0&&y%4===0,k=g<=8?[4,1,1]:[4,4,1],x=[8,8,1],b=[Math.ceil(y/x[0]/k[0]),Math.ceil(g/x[1]/k[1]),Math.ceil(p/x[2]/k[2])],T=w?4:1,S=[...l,g,_/T],E=S.length,A=[...c,_,y/T],z=A.length,v=[p,g,y/T],D=[{type:6,data:g},{type:6,data:y},{type:6,data:_}];Pt(t,D),D.push(...X(f,S,A));let q=["rank","rank"],Y=e.length>2;Y&&(D.push(...X(e[2].dims)),q.push("rank")),D.push(...X(v));let W=H=>{let oe=f.length,O=ga("batchDims",e[0].dataType,oe,1),P=Ee(e[0].dataType),ee=R("a",e[0].dataType,E,T),te=R("b",e[1].dataType,z,T),Z=F("result",e[0].dataType,v.length,T),ie=[ee,te];if(Y){let $e=i?T:1;ie.push(R("bias",e[2].dataType,e[2].dims.length,$e))}let N=[{name:"dim_a_outer",type:"i32"},{name:"dim_b_outer",type:"i32"},{name:"dim_inner",type:"i32"}];Lt(t,N);let Q=Ee(Z.type.tensor),K=Ut(t,Z.type.value,Q),V=hl(T,Y,K,[O,ee,te,Z],i);return`
  ${H.registerUniforms(N).registerInternalVariables(O).declareVariables(...ie,Z)}
  ${V}
  ${w?Yi(k,x,P,O):Zi(k,x,P,O)}
                   `};return{name:"MatMul",shaderCache:{hint:`${k};${t.activation};${w};${i}`,inputDependencies:q},getRunData:()=>({outputs:[{dims:a?a(n):n,dataType:e[0].dataType}],dispatchGroup:{x:b[0],y:b[1],z:b[2]},programUniforms:D}),getShaderSource:W}}}),ml,Bf,Dy=U(()=>{"use strict";J(),ot(),re(),Wt(),$a(),Ny(),ka(),ml=(e,t,n,r,i=!1,a,s=4,u=4,l=4,c="f32")=>{let f=D=>{switch(D){case 1:return"resData = x[xIndex];";case 3:return`resData = vec3<${c}>(x[xIndex], x[xIndex + 1], x[xIndex + 2]);`;case 4:return"resData = x[xIndex / 4];";default:throw new Error(`innerElementSize ${D} is not supported.`)}},p=D=>{switch(D){case 1:return"return w[row * i32(uniforms.w_shape[3]) + colIn];";case 4:return"return w[row * i32(uniforms.w_shape[3]) / 4 + colIn];";default:throw new Error(`innerElementSize ${D} is not supported.`)}},g=e?`
    let coord = vec4<i32>(batch, xRow, xCol, xCh);
    `:`
    let coord = vec4<i32>(batch, xCh, xRow, xCol);
    `,_=e?`
    let coords = vec4<i32>(
      batch,
      row / outWidth,
      row % outWidth,
      col);
    `:`
    let coords = vec4<i32>(
      batch,
      row,
      col / outWidth,
      col % outWidth);
    `,y=e?"i32(uniforms.x_shape[1])":"i32(uniforms.x_shape[2])",w=e?"i32(uniforms.x_shape[2])":"i32(uniforms.x_shape[3])",k=e?"row":"col",x=e?"col":"row",b=`
    let inChannels = i32(uniforms.w_shape[2]);
    let outWidth = ${e?"i32(uniforms.result_shape[2])":"i32(uniforms.result_shape[3])"};
    let outRow = ${k} / outWidth;
    let outCol = ${k} % outWidth;

    let WRow = ${x} / (i32(uniforms.w_shape[1]) * inChannels);
    let WCol = ${x} / inChannels % i32(uniforms.w_shape[1]);
    let xRow = outRow * uniforms.stride[0] + uniforms.dilation[0] * WRow - uniforms.pad[0];
    let xCol = outCol * uniforms.stride[1] + uniforms.dilation[1] * WCol - uniforms.pad[1];
    let xCh = ${x} % inChannels;
    var resData = ${ze(s,c)}(0.0);
    // The bounds checking is always needed since we use it to pad zero for
    // the 'same' padding type.
    if (xRow >= 0 && xRow < ${y} && xCol >= 0 && xCol < ${w}) {
      ${g}
      let xIndex = getIndexFromCoords4D(coord, vec4<i32>(uniforms.x_shape));
      ${f(s)}
    }
    return resData;`,T=e?t&&r?`
    let col = colIn * ${s};
    ${b}`:`
    let col = colIn * ${s};
    if (row < uniforms.dim_a_outer && col < uniforms.dim_inner) {
      ${b}
    }
    return ${ze(s,c)}(0.0);`:r&&n?`
    let col = colIn * ${s};
    ${b}`:`
    let col = colIn * ${s};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${b}
    }
    return ${ze(s,c)}(0.0);`,S=e?r&&n?p(u):`
    let col = colIn * ${u};
    if (row < uniforms.dim_inner && col < uniforms.dim_b_outer) {
      ${p(u)}
    }
    return ${ze(u,c)}(0.0);`:`
    let col = colIn * ${u};
    if (row < uniforms.dim_inner && col < uniforms.dim_a_outer) {
      ${p(u)}
    }
    return ${ze(u,c)}(0.0);`,E=ze(l,c),A=ze(e?s:u,c),z=ze(e?u:s,c),v=Ut(a,E,c);return`
    fn mm_readA(batch: i32, row : i32, colIn : i32) -> ${A} {
      ${e?T:S}
    }

    fn mm_readB(batch: i32, row : i32, colIn : i32) -> ${z} {
      ${e?S:T}
    }

    fn mm_write(batch: i32, row : i32, colIn : i32, valueIn : ${E}) {
      let col = colIn * ${l};
      if (row < uniforms.dim_a_outer && col < uniforms.dim_b_outer)
      {
      var value = valueIn;
      let outWidth = ${e?"i32(uniforms.result_shape[2])":"i32(uniforms.result_shape[3])"};
      ${_}
      ${Mf(i)}
      ${v}
      setOutputAtCoords(coords[0], coords[1], coords[2], coords[3], value);
      }
    }`},Bf=(e,t,n,r,i,a,s,u,l)=>{let c=t.format==="NHWC",f=c?e[0].dims[3]:e[0].dims[1],p=n[0],g=c?n[2]:n[3],_=c?n[1]:n[2],y=c?n[3]:n[1],w=c&&(f%4===0||f%3===0)&&y%4===0,k=c?y:g*_,x=c?g*_:y,b=[8,8,1],T=r<=8?[4,1,1]:[4,4,1],S=[Math.ceil(k/b[0]/T[0]),Math.ceil(x/b[1]/T[1]),Math.ceil(p/b[2]/T[2])];de("verbose",()=>`[conv2d_mm_webgpu] dispatch = ${S}`);let E=w?c&&f%4!==0?3:4:1,A=b[1]*T[1],z=b[0]*T[0],v=Math.max(b[0]*E,b[1]),D=r%A===0,q=i%z===0,Y=a%v===0,W=w?[E,4,4]:[1,1,1],H=[{type:6,data:r},{type:6,data:i},{type:6,data:a},{type:6,data:[t.pads[0],t.pads[1]]},{type:6,data:t.strides},{type:6,data:t.dilations}];Pt(t,H),H.push(...X(e[0].dims,e[1].dims));let oe=["rank","rank"];s&&(H.push(...X(e[2].dims)),oe.push("rank")),H.push(...X(n));let O=P=>{let ee=[{name:"dim_a_outer",type:"i32"},{name:"dim_b_outer",type:"i32"},{name:"dim_inner",type:"i32"},{name:"pad",type:"i32",length:2},{name:"stride",type:"i32",length:2},{name:"dilation",type:"i32",length:2}];Lt(t,ee);let te=w?4:1,Z=Ee(e[0].dataType),ie=`
      fn setOutputAtIndex(flatIndex : i32, value : ${w?`vec4<${Z}>`:Z}) {
        result[flatIndex] = ${w?`vec4<${Z}>`:Z}(value);
      }
      fn setOutputAtCoords(d0 : i32, d1 : i32, d2 : i32, d3 : i32, value : ${w?`vec4<${Z}>`:Z}) {
        let flatIndex = getOutputIndexFromCoords(vec4<i32>(d0, d1, d2, d3));
        setOutputAtIndex(flatIndex ${w?"/ 4":""}, value);
      }`,N=R("x",e[0].dataType,e[0].dims.length,E===3?1:E),Q=R("w",e[1].dataType,e[1].dims.length,te),K=[N,Q],V=F("result",e[0].dataType,n.length,te);if(s){let $e=R("bias",e[2].dataType,e[2].dims.length,te);K.push($e),ie+=`
        fn getBiasByOutputCoords(coords : vec4<i32>) -> ${w?`vec4<${Z}>`:Z} {
          return bias[coords.${c?"w":"y"}${w?"/ 4":""}];
        }`}return`
        ${Rf("uniforms.result_strides")}
        //struct Uniforms { xShape : vec4<i32>, wShape : vec4<i32>, outShape : vec4<i32>,
        //  outShapeStrides: vec3<i32>, filterDims : vec2<i32>, pad : vec2<i32>, stride : vec2<i32>,
        //  dilation : vec2<i32>, dimAOuter : i32, dimBOuter : i32, dimInner : i32 };
        ${P.registerUniforms(ee).declareVariables(...K,V)}
        ${ie}
        ${ml(c,D,q,Y,s,t,W[0],W[1],W[2],Z)}
        ${w?Yi(T,b,Z,void 0,!c,v):Zi(T,b,Z,void 0,!c,v,!1,void 0,u)}`};return{name:"Conv2DMatMul",shaderCache:{hint:`${t.cacheKey};${E};${w};${D};${q};${Y};${A};${z};${v}`,inputDependencies:oe},getRunData:()=>({outputs:[{dims:l?l(n):n,dataType:e[0].dataType}],dispatchGroup:{x:S[0],y:S[1],z:S[2]},programUniforms:H}),getShaderSource:O}}}),gl,di,ln,yl,ci,_l,Nf,Df,Uy=U(()=>{"use strict";J(),ot(),ne(),re(),Wt(),$a(),gl=e=>{let t=1;for(let n=0;n<e.length;n++)t*=e[n];return t},di=e=>typeof e=="number"?[e,e,e]:e,ln=(e,t)=>t<=1?e:e+(e-1)*(t-1),yl=(e,t,n,r=1)=>{let i=ln(t,r);return Math.floor((e[0]*(n-1)-n+i)/2)},ci=(e,t,n,r,i)=>{i==null&&(i=yl(e,t[0],r[0]));let a=[0,0,0,n];for(let s=0;s<3;s++)e[s]+2*i>=t[s]&&(a[s]=Math.trunc((e[s]-t[s]+2*i)/r[s]+1));return a},_l=(e,t,n,r,i,a,s,u,l,c)=>{let f,p,g,_;if(e==="VALID"&&(e=0),typeof e=="number"){f={top:e,bottom:e,left:e,right:e,front:e,back:e};let y=ci([t,n,r,1],[u,l,c],1,[i,a,s],e);p=y[0],g=y[1],_=y[2]}else if(Array.isArray(e)){if(!e.every((w,k,x)=>w===x[0]))throw Error(`Unsupported padding parameter: ${e}`);f={top:e[0],bottom:e[1],left:e[2],right:e[3],front:e[4],back:e[5]};let y=ci([t,n,r,1],[u,l,c],1,[i,a,s],e[0]);p=y[0],g=y[1],_=y[2]}else if(e==="SAME_UPPER"){p=Math.ceil(t/i),g=Math.ceil(n/a),_=Math.ceil(r/s);let y=(p-1)*i+u-t,w=(g-1)*a+l-n,k=(_-1)*s+c-r,x=Math.floor(y/2),b=y-x,T=Math.floor(w/2),S=w-T,E=Math.floor(k/2),A=k-E;f={top:T,bottom:S,left:E,right:A,front:x,back:b}}else throw Error(`Unknown padding parameter: ${e}`);return{padInfo:f,outDepth:p,outHeight:g,outWidth:_}},Nf=(e,t,n,r,i,a=!1,s="channelsLast")=>{let u,l,c,f,p;if(s==="channelsLast")[u,l,c,f,p]=e;else if(s==="channelsFirst")[u,p,l,c,f]=e;else throw new Error(`Unknown dataFormat ${s}`);let[g,,_,y,w]=t,[k,x,b]=di(n),[T,S,E]=di(r),A=ln(_,T),z=ln(y,S),v=ln(w,E),{padInfo:D,outDepth:q,outHeight:Y,outWidth:W}=_l(i,l,c,f,k,x,b,A,z,v),H=a?g*p:g,oe=[0,0,0,0,0];return s==="channelsFirst"?oe=[u,H,q,Y,W]:s==="channelsLast"&&(oe=[u,q,Y,W,H]),{batchSize:u,dataFormat:s,inDepth:l,inHeight:c,inWidth:f,inChannels:p,outDepth:q,outHeight:Y,outWidth:W,outChannels:H,padInfo:D,strideDepth:k,strideHeight:x,strideWidth:b,filterDepth:_,filterHeight:y,filterWidth:w,effectiveFilterDepth:A,effectiveFilterHeight:z,effectiveFilterWidth:v,dilationDepth:T,dilationHeight:S,dilationWidth:E,inShape:e,outShape:oe,filterShape:t}},Df=(e,t,n,r,i,a)=>{let s=a==="channelsLast",u=s?e[0].dims[3]:e[0].dims[1],l=!1,c=[64,1,1],f={x:n.map((b,T)=>T)},p=[Math.ceil(gl(f.x.map(b=>n[b]))/c[0]),1,1];de("verbose",()=>`[conv3d_naive_webgpu] dispatch = ${p}`);let g=l?s&&u%4!==0?3:4:1,_=M.size(n),y=[{type:12,data:_},{type:12,data:r},{type:12,data:i},{type:12,data:t.strides},{type:12,data:t.dilations}];Pt(t,y),y.push(...X(e[0].dims,e[1].dims));let w=["rank","rank"],k=e.length===3;k&&(y.push(...X(e[2].dims)),w.push("rank")),y.push(...X(n));let x=b=>{let T=[{name:"output_size",type:"u32"},{name:"filter_dims",type:"u32",length:r.length},{name:"pads",type:"u32",length:i.length},{name:"strides",type:"u32",length:t.strides.length},{name:"dilations",type:"u32",length:t.dilations.length}];Lt(t,T);let S=l?4:1,E=Ee(e[0].dataType),A=R("x",e[0].dataType,e[0].dims.length,g===3?1:g),z=R("W",e[1].dataType,e[1].dims.length,S),v=[A,z],D=F("result",e[0].dataType,n.length,S),q="";if(k){let H=R("bias",e[2].dataType,e[2].dims.length,S);v.push(H),q+=`
        fn getBiasByOutputCoords(coords : array<u32, 5>) -> ${l?`vec4<${E}>`:E} {
          return bias[${s?j("coords",4,5):j("coords",1,5)}${l?"/ 4":""}];
        }`}let Y=ze(g,E),W=Ut(t,Y,E);return`
            ${q}
            fn getX(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> ${E} {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${A.getByIndices("aIndices")};
            }
            fn getW(d0 : u32, d1 : u32, d2 : u32, d3 : u32, d4 : u32) -> ${E} {
              let aIndices = array<u32, 5>(d0, d1, d2, d3, d4);
              return ${z.getByIndices("aIndices")};
            }
          ${b.registerUniforms(T).declareVariables(...v,D)}
          ${b.mainStart()}
          ${b.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
              let coords = ${D.offsetToIndices("global_idx")};
              let batch = ${j("coords",0,A.rank)};
              let d2 = ${s?j("coords",A.rank-1,A.rank):j("coords",1,A.rank)};
              let xFRCCorner = vec3<u32>(${s?j("coords",1,A.rank):j("coords",2,A.rank)},
              ${s?j("coords",2,A.rank):j("coords",3,A.rank)},
              ${s?j("coords",3,A.rank):j("coords",4,A.rank)}) * uniforms.strides - uniforms.pads;
              let xFCorner = xFRCCorner.x;
              let xRCorner = xFRCCorner.y;
              let xCCorner = xFRCCorner.z;
              let xShapeY = ${s?j("uniforms.x_shape",1,A.rank):j("uniforms.x_shape",2,A.rank)};
              let xShapeZ = ${s?j("uniforms.x_shape",2,A.rank):j("uniforms.x_shape",3,A.rank)};
              let xShapeW = ${s?j("uniforms.x_shape",3,A.rank):j("uniforms.x_shape",4,A.rank)};
              let xShapeU = ${s?j("uniforms.x_shape",4,A.rank):j("uniforms.x_shape",1,A.rank)};
              let inputDepthNearestVec4 = (xShapeU / 4) * 4;
              let inputDepthVec4Remainder = xShapeU % 4;

              var value = ${E}(0);
              for (var wF = 0u; wF < uniforms.filter_dims[0]; wF++) {
                let xF = xFCorner + wF * uniforms.dilations[0];
                if (xF < 0 || xF >= xShapeY) {
                  continue;
                }

                for (var wR = 0u; wR < uniforms.filter_dims[1]; wR++) {
                  let xR = xRCorner + wR * uniforms.dilations[1];
                  if (xR < 0 || xR >= xShapeZ) {
                    continue;
                  }

                  for (var wC = 0u; wC < uniforms.filter_dims[2]; wC++) {
                    let xC = xCCorner + wC * uniforms.dilations[2];
                    if (xC < 0 || xC >= xShapeW) {
                      continue;
                    }

                    for (var d1 = 0u; d1 < inputDepthNearestVec4; d1 += 4) {
                      ${s?`let xValues = vec4<${E}>(
                               getX(batch, xF, xR, xC, d1),
                               getX(batch, xF, xR, xC, d1 + 1),
                               getX(batch, xF, xR, xC, d1 + 2),
                               getX(batch, xF, xR, xC, d1 + 3));
                            `:`let xValues = vec4<${E}>(
                               getX(batch, d1, xF, xR, xC),
                               getX(batch, d1 + 1, xF, xR, xC),
                               getX(batch, d1 + 2, xF, xR, xC),
                               getX(batch, d1 + 3, xF, xR, xC));
                            `}
                            let wValues = vec4<${E}>(
                              getW(d2, d1, wF, wR, wC),
                              getW(d2, d1 + 1, wF, wR, wC),
                              getW(d2, d1 + 2, wF, wR, wC),
                              getW(d2, d1 + 3, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                    if (inputDepthVec4Remainder == 1) {
                        ${s?`value += getX(batch, xF, xR, xC, inputDepthNearestVec4)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);`:`value += getX(batch, inputDepthNearestVec4, xF, xR, xC)
                          * getW(d2, inputDepthNearestVec4, wF, wR, wC);`}
                    } else if (inputDepthVec4Remainder == 2) {
                      ${s?`let xValues = vec2<${E}>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1));
                      `:`let xValues = vec2<${E}>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC));
                    `}
                    let wValues = vec2<${E}>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC));
                      value += dot(xValues, wValues);
                    } else if (inputDepthVec4Remainder == 3) {
                      ${s?`let xValues = vec3<${E}>(
                        getX(batch, xF, xR, xC, inputDepthNearestVec4),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 1),
                        getX(batch, xF, xR, xC, inputDepthNearestVec4 + 2));
                      `:`let xValues = vec3<${E}>(
                        getX(batch, inputDepthNearestVec4, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 1, xF, xR, xC),
                        getX(batch, inputDepthNearestVec4 + 2, xF, xR, xC));
                    `}
                    let wValues = vec3<${E}>(
                      getW(d2, inputDepthNearestVec4, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 1, wF, wR, wC),
                      getW(d2, inputDepthNearestVec4 + 2, wF, wR, wC));
                      value += dot(xValues, wValues);
                    }
                  }
                }
              }
              ${k?"value = value + getBiasByOutputCoords(coords)":""};
              ${W}
              result[global_idx] = ${E}(value);
          }`};return{name:"Conv3DNaive",shaderCache:{hint:`${t.cacheKey};${s};${g};${k}`,inputDependencies:w},getRunData:()=>({outputs:[{dims:n,dataType:e[0].dataType}],dispatchGroup:{x:p[0],y:p[1],z:p[2]},programUniforms:y}),getShaderSource:x}}}),Uf,Pf,Py=U(()=>{"use strict";J(),ne(),re(),Wt(),Uf=(e,t,n,r)=>{let i=e.length>2,a=i?"value += b[output_channel];":"",s=e[0].dims,u=e[1].dims,l=t.format==="NHWC",c=l?n[3]:n[1],f=c/t.group,p=l&&f>=4?ke(c):1,g=M.size(n)/p,_=[{type:12,data:g},{type:12,data:t.dilations},{type:12,data:[t.strides[0],t.strides[1]]},{type:12,data:[t.pads[0],t.pads[1]]},{type:12,data:f}];Pt(t,_),_.push(...X(s,[u[0],u[1],u[2],u[3]/p]));let y=i?["rank","rank","rank"]:["rank","rank"];_.push(...X([n[0],n[1],n[2],n[3]/p]));let w=k=>{let x=F("output",e[0].dataType,n.length,p),b=Ee(x.type.tensor),T=Ut(t,x.type.value,b),S=R("x",e[0].dataType,s.length),E=R("w",e[1].dataType,u.length,p),A=[S,E];i&&A.push(R("b",e[2].dataType,e[2].dims,p));let z=[{name:"output_size",type:"u32"},{name:"dilations",type:"u32",length:t.dilations.length},{name:"strides",type:"u32",length:2},{name:"pads",type:"u32",length:2},{name:"output_channels_per_group",type:"u32"}];Lt(t,z);let v=l?`
      for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[0]; wHeight++) {
        let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

        if (xHeight < 0u || xHeight >= uniforms.x_shape[1]) {
          continue;
        }

        for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[1]; wWidth++) {
          let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
          if (xWidth < 0u || xWidth >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[2]; wInChannel++) {
            let input_channel = in_channel_offset + wInChannel;
            let xVal = ${S.get("batch","xHeight","xWidth","input_channel")};
            let wVal = ${E.get("wHeight","wWidth","wInChannel","output_channel")};
            value += xVal * wVal;
          }
        }
      }
      `:`
      for (var wInChannel: u32 = 0u; wInChannel < uniforms.w_shape[1]; wInChannel++) {
        let input_channel = in_channel_offset + wInChannel;
        for (var wHeight: u32 = 0u; wHeight < uniforms.w_shape[2]; wHeight++) {
          let xHeight = xRCCorner.x + wHeight * uniforms.dilations[0];

          if (xHeight < 0u || xHeight >= uniforms.x_shape[2]) {
            continue;
          }

          for (var wWidth: u32 = 0u; wWidth < uniforms.w_shape[3]; wWidth++) {
            let xWidth = xRCCorner.y + wWidth * uniforms.dilations[1];
            if (xWidth < 0u || xWidth >= uniforms.x_shape[3]) {
              continue;
            }

            let xVal = ${S.get("batch","input_channel","xHeight","xWidth")};
            let wVal = ${E.get("output_channel","wInChannel","wHeight","wWidth")};
            value += xVal * wVal;
          }
        }
      }
      `;return`
  ${k.registerUniforms(z).declareVariables(...A,x)}

  ${k.mainStart()}
    ${k.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let outputIndices = ${x.offsetToIndices("global_idx")};
    let batch: u32 = outputIndices[0];
    let output_channel: u32 = outputIndices[${l?3:1}];
    let xRCCorner: vec2<u32> = vec2<u32>(outputIndices[${l?1:2}], outputIndices[${l?2:3}]) * uniforms.strides - uniforms.pads;
    let group_id: u32 = output_channel * ${p} / uniforms.output_channels_per_group;
    var in_channel_offset = group_id * uniforms.w_shape[${l?2:1}];

    var value: ${x.type.value} = ${x.type.value}(0);
    ${v}
    ${a}
    ${T}
    ${x.setByOffset("global_idx","value")}
  }`};return{name:"GroupedConv",shaderCache:{hint:`${t.cacheKey}_${p}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:r?r(n):n,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:_}),getShaderSource:w}},Pf=(e,t,n,r)=>{let i=e.length>2,a=ke(n[3]),s=ke(n[2]),u=M.size(n)/a/s,l=[e[0].dims[0],e[0].dims[1],e[0].dims[2],e[0].dims[3]/a],c=[e[1].dims[0],e[1].dims[1],e[1].dims[2],e[1].dims[3]/a],f=[n[0],n[1],n[2],n[3]/a],p=[{type:12,data:u},{type:6,data:[t.strides[0],t.strides[1]]},{type:6,data:[t.pads[0],t.pads[1]]}];Pt(t,p),p.push(...X(l,c,f));let g=(s-1)*t.strides[1]+c[1],_=y=>{let w=F("output",e[0].dataType,f.length,a),k=Ee(w.type.tensor),x=Ut(t,w.type.value,k),b=R("x",e[0].dataType,l.length,a),T=R("w",e[1].dataType,c.length,a),S=[b,T];i&&S.push(R("b",e[2].dataType,e[2].dims,a));let E=i?"value += b[output_channel];":"",A=[{name:"output_size",type:"u32"},{name:"strides",type:"i32",length:2},{name:"pads",type:"i32",length:2}];return Lt(t,A),`
  ${y.registerUniforms(A).declareVariables(...S,w)}
  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let width0 = uniforms.output_shape[3];
    let output_channel = global_idx % width0;
    var index1 = global_idx / width0;
    let width1 = uniforms.output_shape[2] / ${s}u;
    let col = (index1 % width1) * ${s}u;
    index1 = index1 / width1;
    let row = index1 % uniforms.output_shape[1];
    let batch = index1 / uniforms.output_shape[1];

    let x_corner = vec2<i32>(i32(row), i32(col)) * uniforms.strides - uniforms.pads;

    var x_vals: array<${b.type.value}, ${g}>;
    var values: array<${w.type.value}, ${s}>;
    let input_channel = output_channel;
    // Use constant instead of uniform can give better performance for w's height/width.
    for (var w_height: u32 = 0u; w_height < ${c[0]}; w_height++) {
      let x_height = x_corner.x + i32(w_height);
      if (x_height >= 0 && u32(x_height) < uniforms.x_shape[1]) {
        for (var i = 0; i < ${g}; i++) {
          let x_width = x_corner.y + i;
          if (x_width >= 0 && u32(x_width) < uniforms.x_shape[2]) {
            x_vals[i] = ${b.get("batch","u32(x_height)","u32(x_width)","input_channel")};
          } else {
            x_vals[i] = ${b.type.value}(0);
          }
        }
        for (var w_width: u32 = 0u; w_width < ${c[1]}; w_width++) {
          let w_val = ${T.get("w_height","w_width","0","output_channel")};
          for (var i = 0u; i < ${s}u; i++) {
            values[i] = fma(x_vals[i * u32(uniforms.strides[1]) + w_width], w_val, values[i]);
          }
        }
      }
    }

    for (var i = 0u; i < ${s}u; i++) {
      var value = values[i];
      ${E}
      ${x}
      ${w.set("batch","row","col + i","output_channel","value")};
    }
  }`};return{name:"GroupedConv-Vectorize",shaderCache:{hint:`${t.cacheKey};${a};${s};${g};${c[0]};${c[1]}`,inputDependencies:i?["rank","rank","type"]:["rank","rank"]},getRunData:()=>({outputs:[{dims:r?r(n):n,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:p}),getShaderSource:_}}}),bl,Fn,wl,Vn,Qi,pi,$l,xl,Ji,Ly=U(()=>{"use strict";ne(),Dy(),Uy(),ka(),Py(),Wt(),va(),wt(),bl=(e,t,n,r,i,a)=>{let s=e[0],u=e.slice(a?1:2,a?3:4),l=u.length,c=t[0],f=t.slice(2).map((g,_)=>g+(g-1)*(n[_]-1)),p=u.map((g,_)=>g+r[_]+r[_+l]).map((g,_)=>Math.floor((g-f[_]+i[_])/i[_]));return p.splice(0,0,s),p.splice(a?3:1,0,c),p},Fn=[2,3,1,0],wl=(e,t)=>{if(!e||e.length!==2&&e.length!==3)throw new Error("Conv requires 2 or 3 inputs");if(e[0].dims.length>5)throw new Error("greater than 5D is not supported");if(e[0].dims.length!==e[1].dims.length)throw new Error("filter does not have same dimension as input");let n=e[0].dims[t.format==="NHWC"?e[0].dims.length-1:1],r=e[1].dims[1]*t.group;if(n!==r)throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");if(e.length===3&&(e[2].dims.length!==1||e[1].dims[0]!==e[2].dims[0]))throw new Error("invalid bias");let i=e[0].dims.length-2;if(t.dilations.length!==i)throw new Error(`dilations should be ${i}D`);if(t.strides.length!==i)throw new Error(`strides should be ${i}D`);if(t.pads.length!==i*2)throw new Error(`pads should be ${i*2}D`);if(t.kernelShape.length!==0&&t.kernelShape.length!==e[1].dims.length-2)throw new Error("invalid kernel shape")},Vn=(e,t)=>{let n=e.kernelShape.slice();n.length<t[1].dims.length-2&&n.push(...Array(t[1].dims.length-2-n.length).fill(0));for(let a=2;a<t[1].dims.length;++a)n[a-2]===0&&(n[a-2]=t[1].dims[a]);let r=e.pads.slice();nr.adjustPadsBasedOnAutoPad(t[0].dims,e.strides,e.dilations,n,r,e.format==="NHWC",e.autoPad);let i=Object.assign({},e);return Object.assign(i,{kernelShape:n,pads:r}),i},Qi=e=>{let t=wa(e),n=e.format,r=["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][e.auto_pad],i=e.dilations,a=e.group,s=e.kernel_shape,u=e.pads,l=e.strides,c=e.w_is_const();return{autoPad:r,format:n,dilations:i,group:a,kernelShape:s,pads:u,strides:l,wIsConst:c,...t,cacheKey:`${e.format};${t.activation};`}},pi=(e,t,n,r)=>{let i=n.format==="NHWC",a=bl(t[0].dims,t[1].dims,n.dilations,n.pads,n.strides,i);if(n.group!==1){let A=[t[0]];if(i){let z=e.kernelCustomData.wT??e.compute(De(t[1],Fn),{inputs:[1],outputs:[n.wIsConst?-2:-1]})[0];n.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=z),A.push(z)}else A.push(t[1]);t.length===3&&A.push(t[2]),!e.adapterInfo.isArchitecture("ampere")&&i&&t[1].dims[0]===n.group&&t[1].dims[1]===1&&n.dilations[0]===1&&n.dilations[1]===1?e.compute(Pf(A,n,a,r),{inputs:A}):e.compute(Uf(A,n,a,r),{inputs:A});return}let s=t.length===3,u=t[0].dims[i?1:2],l=t[0].dims[i?2:3],c=t[0].dims[i?3:1],f=t[1].dims[2],p=t[1].dims[3],g=a[i?1:2],_=a[i?2:3],y=a[i?3:1],w=i&&f===u&&p===l&&n.pads[0]===0&&n.pads[1]===0;if(w||f===1&&p===1&&n.dilations[0]===1&&n.dilations[1]===1&&n.strides[0]===1&&n.strides[1]===1&&n.pads[0]===0&&n.pads[1]===0){let A=a[0],z,v,D,q=[];if(i){let H=e.kernelCustomData.wT??e.compute(De(t[1],Fn),{inputs:[1],outputs:[n.wIsConst?-2:-1]})[0];if(n.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=H),w){let oe=u*l*c;z=t[0].reshape([1,A,oe]),v=H.reshape([1,oe,y]),D=[1,A,y]}else z=t[0].reshape([A,u*l,c]),v=H.reshape([1,c,y]),D=[A,g*_,y];q.push(z),q.push(v)}else z=t[0].reshape([A,c,u*l]),v=t[1].reshape([1,y,c]),D=[A,y,g*_],q.push(v),q.push(z);s&&q.push(t[2]);let Y=D[2],W=q[0].dims[q[0].dims.length-1];Y<8&&W<8?e.compute(xa(q,n,a,D,i,r),{inputs:q}):e.compute(ir(q,n,a,D,i,r),{inputs:q});return}let k=!0,x=e.kernelCustomData.wT??e.compute(De(t[1],Fn),{inputs:[1],outputs:[n.wIsConst?-2:-1]})[0];n.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=x);let b=[t[0],x];s&&b.push(t[2]);let T=i?g*_:y,S=i?y:g*_,E=f*p*c;e.compute(Bf(b,n,a,T,S,E,s,k,r),{inputs:b})},$l=(e,t)=>{let n=t.format==="NHWC",r=[e.inputs[0].reshape(n?[e.inputs[0].dims[0],1,e.inputs[0].dims[1],e.inputs[0].dims[2]]:[e.inputs[0].dims[0],e.inputs[0].dims[1],1,e.inputs[0].dims[2]]),e.inputs[1].reshape([e.inputs[1].dims[0],e.inputs[1].dims[1],1,e.inputs[1].dims[2]])];e.inputs.length===3&&r.push(e.inputs[2]);let i=[0,t.pads[0],0,t.pads[1]],a=[1].concat(t.strides),s=[1].concat(t.dilations),u=[1].concat(t.kernelShape),l=Vn({...t,pads:i,strides:a,dilations:s,kernelShape:u},r);pi(e,r,l,c=>n?[c[0],c[2],c[3]]:[c[0],c[1],c[3]])},xl=(e,t,n)=>{let r=n.format==="NHWC"?"channelsLast":"channelsFirst",i=Vn(n,t),a=n.autoPad==="NOTSET"?n.pads:n.autoPad,s=Nf(t[0].dims,t[1].dims,n.strides,n.dilations,a,!1,r);e.compute(Df(t,i,s.outShape,[s.filterDepth,s.filterHeight,s.filterWidth],[s.padInfo.front,s.padInfo.top,s.padInfo.left],r))},Ji=(e,t)=>{if(wl(e.inputs,t),e.inputs[0].dims.length===3)$l(e,t);else if(e.inputs[0].dims.length===5)xl(e,e.inputs,t);else{let n=Vn(t,e.inputs);pi(e,e.inputs,n)}}}),Lf,qy=U(()=>{"use strict";J(),ot(),ne(),re(),Lf=(e,t,n)=>{let r=e.length>2,i=t.outputShape,a=t.format==="NHWC",s=t.group,u=e[1].dims,l=u[2]/s,c=u[3],f=a?ke(l):1,p=a&&c===1&&l>=4,g=p?Math.floor(l/4)*4:Math.floor(l/f)*f,_=l-g,y=a?ke(c):1,w=a?c===1?f:y:1,k=M.size(i)/y,x=[Math.ceil(k/64),1,1];de("verbose",()=>`[conv2d_backprop_webgpu] dispatch = ${x}`);let b=["rank","rank"],T=[t.strides[0],t.strides[1]],S=[t.kernelShape[a?1:2],t.kernelShape[a?2:3]],E=[t.dilations[0],t.dilations[1]],A=[S[0]+(t.dilations[0]<=1?0:(t.kernelShape[a?1:2]-1)*(t.dilations[0]-1)),S[1]+(t.dilations[1]<=1?0:(t.kernelShape[a?2:3]-1)*(t.dilations[1]-1))],z=[A[0]-1-Math.floor((t.pads[0]+t.pads[2])/2),A[1]-1-Math.floor((t.pads[1]+t.pads[3])/2)],v=[{type:12,data:k},{type:12,data:T},{type:12,data:S},{type:12,data:E},{type:12,data:A},{type:6,data:z},{type:12,data:g},{type:12,data:l},{type:12,data:c},...X(e[0].dims,e[1].dims)];r&&(v.push(...X(e[2].dims)),b.push("rank")),v.push(...X(i));let D=q=>{let Y=[{name:"output_size",type:"u32"},{name:"strides",type:"u32",length:T.length},{name:"filter_dims",type:"u32",length:S.length},{name:"dilations",type:"u32",length:S.length},{name:"effective_filter_dims",type:"u32",length:A.length},{name:"pads",type:"i32",length:z.length},{name:"input_channels_per_group_int",type:"u32"},{name:"input_channels_per_group",type:"u32"},{name:"output_channels_per_group",type:"u32"}],W=Ee(e[0].dataType),H=a?1:2,oe=a?2:3,O=a?3:1,P=R("W",e[1].dataType,e[1].dims.length,w),ee=R("Dy",e[0].dataType,e[0].dims.length,f),te=[ee,P];r&&te.push(R("bias",e[2].dataType,[i[O]].length,y));let Z=F("result",e[0].dataType,i.length,y),ie=()=>{let K="";if(p)f===4?K+=`
        let xValue = ${ee.getByOffset("x_offset")};
        let wValue = ${P.getByOffset("w_offset")};
        dotProd = dotProd + dot(xValue, wValue);
        x_offset += 1u;
        w_offset += 1u;`:f===2?K+=`
          dotProd = dotProd + dot(vec4<${W}>(${ee.getByOffset("x_offset")}, ${ee.getByOffset("x_offset + 1u")}), vec4<${W}>(${P.getByOffset("w_offset")}, ${P.getByOffset("w_offset + 1u")}));
          x_offset += 2u;
          w_offset += 2u;`:f===1&&(K+=`
          dotProd = dotProd + dot(vec4<${W}>(${ee.getByOffset("x_offset")}, ${ee.getByOffset("x_offset + 1u")}, ${ee.getByOffset("x_offset + 2u")}, ${ee.getByOffset("x_offset + 3u")}), vec4<${W}>(${P.getByOffset("w_offset")}, ${P.getByOffset("w_offset + 1u")}, ${P.getByOffset("w_offset + 2u")}, ${P.getByOffset("w_offset + 3u")}));
          x_offset += 4u;
          w_offset += 4u;`);else if(K+=`
                  let xValue = ${a?ee.getByOffset(`${ee.indicesToOffset(`${ee.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${f}`):ee.get("batch","inputChannel","idyR","idyC")};
        `,f===1)K+=`
          let w_offset = ${P.indicesToOffset(`${P.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel, wOutChannel)`)};
          let wValue = ${P.getByOffset(`w_offset / ${w}`)};
          dotProd = dotProd + xValue * wValue;`;else for(let V=0;V<f;V++)K+=`
            let wValue${V} = ${P.getByOffset(`${P.indicesToOffset(`${P.type.indices}(u32(wRPerm), u32(wCPerm), inputChannel + ${V}, wOutChannel)`)} / ${w}`)};
            dotProd = dotProd + xValue[${V}] * wValue${V};`;return K},N=()=>{if(_===0)return"";if(!p)throw new Error(`packInputAs4 ${p} is not true.`);let K="";if(f===1){K+="dotProd = dotProd";for(let V=0;V<_;V++)K+=`
            + ${ee.getByOffset(`x_offset + ${V}`)} * ${P.getByOffset(`w_offset + ${V}`)}`;K+=";"}else if(f===2){if(_!==2)throw new Error(`Invalid inputChannelsRemainder ${_}.`);K+=`
          let xValue = ${ee.getByOffset("x_offset")};
          let wValue = ${P.getByOffset("w_offset")};
          dotProd = dotProd + dot(xValue, wValue);`}return K},Q=`
            let outputIndices = ${Z.offsetToIndices(`global_idx * ${y}`)};
            let batch = ${Z.indicesGet("outputIndices",0)};
            let d1 = ${Z.indicesGet("outputIndices",O)};
            let r = ${Z.indicesGet("outputIndices",H)};
            let c = ${Z.indicesGet("outputIndices",oe)};
            let dyCorner = vec2<i32>(i32(r), i32(c)) - uniforms.pads;
            let dyRCorner = dyCorner.x;
            let dyCCorner = dyCorner.y;
            let groupId = d1 / uniforms.output_channels_per_group;
            let wOutChannel = d1 - groupId * uniforms.output_channels_per_group;
            // Convolve dy(?, ?, d2) with w(:, :, d1, d2) to compute dx(xR, xC, d1).
            // ? = to be determined. : = across all values in that axis.
            var dotProd = ${Z.type.value}(0.0);
            var wR: u32 = 0;
            if (uniforms.dilations.x == 1) {
              // Minimum wR >= 0 that satisfies (dyRCorner + wR) % (uniforms.strides.x) == 0
              wR = u32(((dyRCorner + i32(uniforms.strides.x) - 1) / i32(uniforms.strides.x)) * i32(uniforms.strides.x) - dyRCorner);
            }
            for (; wR < uniforms.effective_filter_dims.x; wR = wR + 1) {
              if (wR % uniforms.dilations.x != 0) {
                continue;
              }
              let dyR = (${W}(dyRCorner) + ${W}(wR)) / ${W}(uniforms.strides[0]);
              let wRPerm = uniforms.filter_dims.x - 1 - wR / uniforms.dilations.x;
              if (dyR < 0.0 || dyR >= ${W}(uniforms.Dy_shape[${H}]) || fract(dyR) > 0.0 ||
                  wRPerm < 0) {
                continue;
              }
              let idyR: u32 = u32(dyR);
              var wC: u32 = 0;
              if (uniforms.dilations.y == 1) {
                // Minimum wC >= 0 that satisfies (dyCCorner + wC) % (uniforms.strides.y) == 0
                wC = u32(((dyCCorner + i32(uniforms.strides.y) - 1) / i32(uniforms.strides.y)) * i32(uniforms.strides.y) - dyCCorner);
              }
              for (; wC < uniforms.effective_filter_dims.y; wC = wC + 1) {
                if (wC % uniforms.dilations.y != 0) {
                  continue;
                }
                let dyC = (${W}(dyCCorner) + ${W}(wC)) / ${W}(uniforms.strides.y);
                let wCPerm = uniforms.filter_dims.y - 1 - wC / uniforms.dilations.y;
                if (dyC < 0.0 || dyC >= ${W}(uniforms.Dy_shape[${oe}]) ||
                    fract(dyC) > 0.0 || wCPerm < 0) {
                  continue;
                }
                let idyC: u32 = u32(dyC);
                var inputChannel = groupId * uniforms.input_channels_per_group;
                ${p?`
                var x_offset = ${ee.indicesToOffset(`${ee.type.indices}(batch, idyR, idyC, inputChannel)`)} / ${f};
                var w_offset = ${P.indicesToOffset(`${P.type.indices}(wRPerm, wCPerm, inputChannel, wOutChannel)`)} / ${w};
                  `:""}
                for (var d2: u32 = 0; d2 < uniforms.input_channels_per_group_int; d2 = d2 + ${p?4:f}) {
                  ${ie()}
                  inputChannel = inputChannel + ${p?4:f};
                }
                ${N()}
                wC = wC + uniforms.strides.y - 1;
              }
              wR = wR + uniforms.strides[0] - 1;
            }
            let value = dotProd${r?` + bias[d1 / ${y}]`:""};
            ${Z.setByOffset("global_idx","value")};
          `;return`
    ${q.registerUniforms(Y).declareVariables(...te,Z)}
      ${q.mainStart()}
      ${q.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")};
    ${Q}}`};return{name:"ConvTranspose2D",shaderCache:{hint:`${t.cacheKey};${f}${w}${y}${p}${_}`,inputDependencies:b},getRunData:()=>({dispatchGroup:{x:x[0],y:x[1],z:x[2]},outputs:[{dims:n?n(i):i,dataType:e[0].dataType}],programUniforms:v}),getShaderSource:D}}}),vl,kl,Sl,fi,qf,Tl,hi,Il,Wf,Wy=U(()=>{"use strict";qy(),Wt(),wt(),vl=(e,t,n,r,i,a)=>(e-1)*t+n+(r-1)*i+1-a,kl=(e,t,n,r,i)=>{let a=Math.floor(e/2);t==="SAME_UPPER"?(n[r]=a,n[i]=e-a):t==="SAME_LOWER"&&(n[r]=e-a,n[i]=a)},Sl=(e,t,n,r,i,a,s,u,l,c)=>{let f=e.length-2,p=c.length===0;l.length<f&&l.push(...Array(f-l.length).fill(0));let g=e[0],_=t[u?3:1]*i;for(let y=0,w=e.length-f-(u?1:0);y<f;++y,++w){let k=e[w],x=p?k*s[y]:c[y],b=vl(k,s[y],a[y],t[w],n[y],x);kl(b,r,a,y,y+f),p&&c.push(s[y]*(k-1)+l[y]+(t[w]-1)*n[y]+1-a[y]-a[y+f])}c.splice(0,0,g),c.splice(u?3:1,0,_)},fi=(e,t)=>{let n=e.kernelShape.slice();if(e.kernelShape.length===0||e.kernelShape.reduce((p,g)=>p*g,1)===0){n.length=0;for(let p=2;p<t[1].dims.length;++p)n.push(t[1].dims[p])}let r=e.format==="NHWC";n.splice(0,0,t[1].dims[0]),n.splice(r?3:1,0,t[1].dims[1]);let i=e.pads.slice(),a=e.outputShape.slice(),s=e.outputPadding.slice(),u=t[0].dims,l=e.dilations.slice();if(l.reduce((p,g)=>p+g,0)===0){let p=t[0].dims.length-2;l=new Array(p).fill(1)}let c=e.strides.slice();if(c.reduce((p,g)=>p+g,0)===0){let p=t[0].dims.length-2;c=new Array(p).fill(1)}Sl(u,n,l,e.autoPad,e.group,i,c,r,s,a);let f=Object.assign({},e);return Object.assign(f,{kernelShape:n,pads:i,outputPadding:s,outputShape:a,dilations:l,strides:c}),f},qf=e=>{let t=wa(e),n=e.format,r=["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][typeof e.autoPad>"u"?0:e.autoPad],i=e.dilations,a=e.group??1,s=e.kernelShape,u=e.pads,l=e.strides,c=e.wIsConst(),f=e.outputPadding,p=e.outputShape;return{autoPad:r,format:n,dilations:i,group:a,kernelShape:s,outputPadding:f,outputShape:p,pads:u,strides:l,wIsConst:c,...t,cacheKey:`${e.format};${t.activation};`}},Tl=(e,t)=>{if(!e||e.length!==2&&e.length!==3)throw new Error("Conv requires 2 or 3 inputs");if(e[0].dims.length!==4&&e[0].dims.length!==3)throw new Error("currently only support 2-dimensional conv");if(e[0].dims.length!==e[1].dims.length)throw new Error("filter does not have same dimension as input");let n=e[0].dims[t.format==="NHWC"?e[0].dims.length-1:1],r=e[1].dims[0];if(n!==r)throw new Error("FILTER_IN_CHANNEL should be equal to DATA_CHANNEL");let i=e[1].dims[1]*t.group;if(e.length===3&&(e[2].dims.length!==1||e[2].dims[0]!==i))throw new Error("invalid bias");let a=e[0].dims.length-2;if(t.dilations.reduce((s,u)=>s+u,0)>0&&t.dilations.length!==a)throw new Error(`dilations should be ${a}D`);if(t.strides.reduce((s,u)=>s+u,0)>0&&t.strides.length!==a)throw new Error(`strides should be ${a}D`);if(t.pads.reduce((s,u)=>s+u,0)>0&&t.pads.length!==a*2)throw new Error(`pads should be ${a*2}D`);if(t.outputPadding.length!==a&&t.outputPadding.length!==0)throw new Error(`output_padding should be ${a}D`);if(t.kernelShape.reduce((s,u)=>s+u,0)>0&&t.kernelShape.length!==0&&t.kernelShape.length!==e[1].dims.length-2)throw new Error("invalid kernel shape");if(t.outputShape.length!==0&&t.outputShape.length!==e[0].dims.length-2)throw new Error("invalid output shape")},hi=(e,t,n,r)=>{let i=e.kernelCustomData.wT??e.compute(De(t[1],[2,3,0,1]),{inputs:[1],outputs:[n.wIsConst?-2:-1]})[0];n.wIsConst&&!e.kernelCustomData.wT&&(e.kernelCustomData.wT=i);let a=[t[0],i];t.length===3&&a.push(t[2]),e.compute(Lf(a,n,r),{inputs:a})},Il=(e,t)=>{let n=t.format==="NHWC",r=[e.inputs[0].reshape(n?[e.inputs[0].dims[0],1,e.inputs[0].dims[1],e.inputs[0].dims[2]]:[e.inputs[0].dims[0],e.inputs[0].dims[1],1,e.inputs[0].dims[2]]),e.inputs[1].reshape([e.inputs[1].dims[0],e.inputs[1].dims[1],1,e.inputs[1].dims[2]])];e.inputs.length===3&&r.push(e.inputs[2]);let i=t.kernelShape;(i.length===0||i[0]===0)&&(i=[e.inputs[1].dims[2]]);let a=t.dilations;(a.length===0||a[0]===0)&&(a=[1]);let s=t.strides;(s.length===0||s[0]===0)&&(s=[1]);let u=t.pads;u.length===0&&(u=[0,0]),u=[0,u[0],0,u[1]],s=[1].concat(s),a=[1].concat(a),i=[1].concat(i);let l=t.outputPadding;l=[0].concat(l);let c=fi({...t,pads:u,strides:s,dilations:a,kernelShape:i,outputPadding:l},r);hi(e,r,c,f=>n?[f[0],f[2],f[3]]:[f[0],f[1],f[3]])},Wf=(e,t)=>{if(Tl(e.inputs,t),e.inputs[0].dims.length===3)Il(e,t);else{let n=fi(t,e.inputs);hi(e,e.inputs,n)}}}),El,Gf,Ff,Gy=U(()=>{"use strict";J(),ne(),Se(),re(),El=(e,t,n,r)=>{let i=M.size(t),a=t.length,s=R("input",e,a),u=F("output",e,a),l=n.dataType===6?n.getInt32Array()[0]:Number(n.getBigInt64Array()[0]),c=M.normalizeAxis(l,a),f=p=>{let g=` i32(${s.indicesGet("inputIndices","uniforms.axis")}) `,_=j("uniforms.input_shape","uniforms.axis",a),y=r.reverse?g+(r.exclusive?" + 1":""):"0",w=r.reverse?_:g+(r.exclusive?"":" + 1");return`
                ${p.registerUniform("outputSize","u32").registerUniform("axis","u32").declareVariables(s,u)}
                ${p.mainStart()}
                  ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
                  var inputIndices = ${u.offsetToIndices("global_idx")};
                  var sum = ${u.type.value}(0);
                  let first : i32 = ${y};
                  let last : i32 = ${w};
                  for (var i : i32 = first; i < last; i++) {
                    ${s.indicesSet("inputIndices","uniforms.axis","u32(i)")};
                    sum = sum + ${s.getByIndices("inputIndices")};
                  }
                  ${u.setByOffset("global_idx","sum")};
                }`};return{name:"CumSum",shaderCache:{hint:r.cacheKey,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:t,dataType:e}],dispatchGroup:{x:Math.ceil(i/64)},programUniforms:[{type:12,data:i},{type:12,data:c},...X(t,t)]}),getShaderSource:f}},Gf=(e,t)=>{let n=e.inputs[0].dims,r=e.inputs[0].dataType,i=e.inputs[1];e.compute(El(r,n,i,t),{inputs:[0]})},Ff=e=>{let t=e.exclusive===1,n=e.reverse===1;return fe({exclusive:t,reverse:n})}}),Al,Cl,zl,Vf,Hf,Fy=U(()=>{"use strict";J(),ne(),Se(),re(),Al=e=>{if(!e||e.length!==1)throw new Error("DepthToSpace requires 1 input.");if(e[0].dims.length!==4)throw new Error("DepthToSpace requires 4D input.")},Cl=(e,t,n,r)=>{let i=[];i.push(`fn perm(i: ${r.type.indices}) -> ${n.type.indices} {
    var a: ${n.type.indices};`);for(let a=0;a<t;++a)i.push(n.indicesSet("a",e[a],`i[${a}]`));return i.push("return a;}"),i.join(`
`)},zl=(e,t)=>{let n,r,i,a,s,u,l=t.format==="NHWC",c=t.blocksize,f=t.mode==="DCR";l?([n,r,i,a]=e.dims,s=f?[n,r,i,c,c,a/c**2]:[n,r,i,a/c**2,c,c],u=f?[0,1,3,2,4,5]:[0,1,4,2,5,3]):([n,r,i,a]=[e.dims[0],e.dims[2],e.dims[3],e.dims[1]],s=f?[n,c,c,a/c**2,r,i]:[n,a/c**2,c,c,r,i],u=f?[0,3,4,1,5,2]:[0,1,4,2,5,3]);let p=e.reshape(s),g=p.dims.length,_=e.dataType,y=R("a",_,g),w=F("output",_,g),k=x=>`
  ${x.registerUniform("output_size","u32").declareVariables(y,w)}

  ${Cl(u,g,y,w)}

  ${x.mainStart()}
    ${x.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let indices = ${w.offsetToIndices("global_idx")};
    let aIndices = perm(indices);

    ${w.setByOffset("global_idx",y.getByIndices("aIndices"))}
  }`;return{name:"DepthToSpace",shaderCache:{hint:`${e.dims};${t.blocksize};${t.mode}`,inputDependencies:["rank"]},getRunData:x=>{let b=l?[n,r*c,i*c,a/c**2]:[n,a/c**2,r*c,i*c],T=M.size(b),S=p.dims,E=M.sortBasedOnPerm(S,u);return{outputs:[{dims:b,dataType:x[0].dataType}],dispatchGroup:{x:Math.ceil(T/64)},programUniforms:[{type:12,data:T},...X(S,E)]}},getShaderSource:k}},Vf=(e,t)=>{Al(e.inputs),e.compute(zl(e.inputs[0],t))},Hf=e=>fe({blocksize:e.blocksize,mode:e.mode,format:e.format})}),it,dn,Hn,mi,mt,Ol,Ml,Rl,gi,yi,_i,Bl,Nl,bi,Dl,jf,Kf,Vy=U(()=>{"use strict";J(),ne(),Se(),re(),it=256,dn=512,Hn=2*Math.PI,mi=e=>{let t=[],n=e;for(let r of[4,2,3,5])for(;n%r===0;)t.push(r),n/=r;return n===1?t:void 0},mt=e=>{let t=e.toPrecision(9);return/[.eE]/.test(t)?t:`${t}.0`},Ol=(e,t,n,r,i)=>{let a=n/e,s=dn-r,u=c=>`smem[${s}u + base + ${c*t}u]`,l=`  for (var t = local_idx; t < ${a}u; t += ${it}u) {
`;l+=`    let twiddleIndex = t % ${t}u;
    let angleUnit = f32(twiddleIndex);
`,l+=`    var leg: array<vec2<f32>, 5>;
`;for(let c=0;c<e;c++){let f=`${r}u + t + ${c*a}u`;if(c===0)l+=`    leg[0] = smem[${f}];
`;else{let p=i*Hn*c/(e*t);l+=`    { let a = ${mt(p)} * angleUnit; leg[${c}] = cmul(smem[${f}], vec2<f32>(cos(a), sin(a))); }
`}}if(l+=`    let base = (t / ${t}u) * ${t*e}u + twiddleIndex;
`,e===2)l+=`    ${u(0)} = leg[0] + leg[1];
    ${u(1)} = leg[0] - leg[1];
`;else if(e===4){let c=i<0?"vec2<f32>(oddDiff.y, -oddDiff.x)":"vec2<f32>(-oddDiff.y, oddDiff.x)";l+=`    let evenSum = leg[0] + leg[2]; let evenDiff = leg[0] - leg[2];
`,l+=`    let oddSum = leg[1] + leg[3]; let oddDiff = leg[1] - leg[3];
`,l+=`    let oddRot = ${c};
`,l+=`    ${u(0)} = evenSum + oddSum;
    ${u(1)} = evenDiff + oddRot;
`,l+=`    ${u(2)} = evenSum - oddSum;
    ${u(3)} = evenDiff - oddRot;
`}else for(let c=0;c<e;c++){let f=["leg[0]"];for(let p=1;p<e;p++){let g=i*Hn*(p*c)/e,_=mt(Math.cos(g)),y=mt(Math.sin(g));f.push(`vec2<f32>(leg[${p}].x*${_} - leg[${p}].y*${y}, leg[${p}].x*${y} + leg[${p}].y*${_})`)}l+=`    ${u(c)} = ${f.join(" + ")};
`}return`${l}  }
  workgroupBarrier();
`},Ml=(e,t,n)=>{let r="",i=1,a=0;for(let s of e)r+=Ol(s,i,t,a,n),i*=s,a=dn-a;return{code:r,resultOffset:a}},Rl=(e,t,n,r,i)=>{let a=e.dims,s=a.length,u=a[s-1],l=a[t],c=n&&r?(l-1)*2:l;i!==void 0&&(c=i);let f=n&&r?1:2,p=r&&!n?Math.floor(c/2)+1:c,g=a.slice();g[t]=p,g[s-1]=f;let _=1;for(let w=t+1;w<s-1;w++)_*=a[w];let y=M.size(a)/u/l;return{dataType:e.dataType,outputDims:g,length:c,signalLength:l,inner:_,batch:y,inputComponents:u,outputComponents:f,outputLength:p,inverse:n,onesided:r}},gi=(e,t)=>[t,e.length,e.inputComponents,e.outputComponents,e.inverse,e.onesided].join(";"),yi=e=>[{type:12,data:e.batch},{type:12,data:e.signalLength},{type:12,data:e.inner},{type:12,data:e.outputLength}],_i=(e,t,n)=>e.registerUniform("batch","u32").registerUniform("signalLength","u32").registerUniform("inner","u32").registerUniform("outputLength","u32").declareVariables(t,n),Bl=e=>{let{dataType:t,length:n,inputComponents:r,outputComponents:i,inverse:a,onesided:s}=e,u=Ie(t),l=a?1:-1,c=a?1/n:1,f=mi(n),p=g=>{let _=R("x",t,[1]),y=F("y",t,[1]),w=E=>{let A=`inBase + (${E}) * uniforms.inner * ${r}u`,z=`f32(${_.getByOffset(A)})`,v=r===2?`f32(${_.getByOffset(`${A} + 1u`)})`:"0.0";return`vec2<f32>(${z}, ${v})`},k;if(a&&s){let E=Math.floor(n/2)+1,A=n%2===0?`select(provided, provided - 1u, provided == ${E}u)`:"provided";k=`
    let provided = min(uniforms.signalLength, ${E}u);
    for (var i = local_idx; i < ${n}u; i += ${it}u) {
      if (i < provided) { smem[i] = ${w("i")}; } else { smem[i] = vec2<f32>(0.0); }
    }
    workgroupBarrier();
    for (var k = local_idx + 1u; k < ${A}; k += ${it}u) {
      let h = smem[k];
      smem[${n}u - k] = vec2<f32>(h.x, -h.y);
    }
    workgroupBarrier();`}else k=`
    let loadCount = min(uniforms.signalLength, ${n}u);
    for (var i = local_idx; i < ${n}u; i += ${it}u) {
      if (i < loadCount) { smem[i] = ${w("i")}; } else { smem[i] = vec2<f32>(0.0); }
    }
    workgroupBarrier();`;let{code:x,resultOffset:b}=Ml(f,n,l),T=c===1?`smem[${b}u + i]`:`smem[${b}u + i] * ${mt(c)}`,S=i===2?y.setByOffset("off + 1u",`${u}(v.y)`):"";return`
  ${_i(g,_,y)}
  var<workgroup> smem: array<vec2<f32>, ${2*dn}>;
  fn cmul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }
  ${g.mainStart(it)}
    let row = workgroup_index;
    if (row >= uniforms.batch) { return; }
    let outer = row / uniforms.inner;
    let within = row % uniforms.inner;
    let inBase = (outer * uniforms.signalLength * uniforms.inner + within) * ${r}u;
    let outBase = (outer * uniforms.outputLength * uniforms.inner + within) * ${i}u;
    ${k}
${x}    for (var i = local_idx; i < uniforms.outputLength; i += ${it}u) {
      let v = ${T};
      let off = outBase + i * uniforms.inner * ${i}u;
      ${y.setByOffset("off",`${u}(v.x)`)}
      ${S}
    }
  }`};return{name:"DFT",shaderCache:{hint:gi(e,"fft"),inputDependencies:["type"]},getShaderSource:p,getRunData:()=>({outputs:[{dims:e.outputDims,dataType:t}],programUniforms:yi(e),dispatchGroup:{x:e.batch}})}},Nl=e=>{let{dataType:t,length:n,inputComponents:r,outputComponents:i,inverse:a,onesided:s}=e,u=Ie(t),l=a?1:-1,c=a?1/n:1,f=p=>{let g=R("x",t,[1]),_=F("y",t,[1]),y=T=>{let S=`inBase + (${T}) * uniforms.inner * ${r}u`,E=`f32(${g.getByOffset(S)})`,A=r===2?`f32(${g.getByOffset(`${S} + 1u`)})`:"0.0";return`vec2<f32>(${E}, ${A})`},w=a&&s?`fn spectrum(inBase: u32, k: u32) -> vec2<f32> {
    let provided = min(uniforms.signalLength, ${Math.floor(n/2)+1}u);
    if (k < provided) { return ${y("k")}; }
    let m = ${n}u - k;
    if (m < provided) {
      let h = ${y("m")};
      return vec2<f32>(h.x, -h.y);
    }
    return vec2<f32>(0.0, 0.0);
  }`:`fn spectrum(inBase: u32, n: u32) -> vec2<f32> {
    if (n < uniforms.signalLength) { return ${y("n")}; }
    return vec2<f32>(0.0, 0.0);
  }`,k=`
      let angle = ${mt(l*Hn)} * f32(knMod) / ${mt(n)};
      acc += cmul(spectrum(inBase, n), vec2<f32>(cos(angle), sin(angle)));
      knMod += k;
      if (knMod >= ${n}u) { knMod -= ${n}u; }`,x=i===2?_.setByOffset("off + 1u",`${u}(v.y)`):"",b=c===1?"acc":`acc * ${mt(c)}`;return`
  ${_i(p,g,_)}
  fn cmul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }
  ${w}
  ${p.mainStart(it)}
    let row = workgroup_index;
    if (row >= uniforms.batch) { return; }
    let outer = row / uniforms.inner;
    let within = row % uniforms.inner;
    let inBase = (outer * uniforms.signalLength * uniforms.inner + within) * ${r}u;
    let outBase = (outer * uniforms.outputLength * uniforms.inner + within) * ${i}u;
    for (var k = local_idx; k < uniforms.outputLength; k += ${it}u) {
      var acc = vec2<f32>(0.0, 0.0);
      var knMod = 0u;
      for (var n = 0u; n < ${n}u; n++) {${k}
      }
      let v = ${b};
      let off = outBase + k * uniforms.inner * ${i}u;
      ${_.setByOffset("off",`${u}(v.x)`)}
      ${x}
    }
  }`};return{name:"DFT",shaderCache:{hint:gi(e,"direct"),inputDependencies:["type"]},getShaderSource:f,getRunData:()=>({outputs:[{dims:e.outputDims,dataType:t}],programUniforms:yi(e),dispatchGroup:{x:e.batch}})}},bi=e=>{if(!e||e.dataType===0)return;if(M.size(e.dims)!==1)throw new Error("DFT optional scalar inputs must have exactly 1 element.");if(e.dataType===6)return e.getInt32Array()[0];let t=Number(e.getBigInt64Array()[0]);if(!Number.isSafeInteger(t))throw new Error("DFT optional scalar inputs are out of JavaScript safe integer range.");return t},Dl=e=>{if(!e||e.length<1)throw new Error("DFT requires at least 1 input.");let t=e[0].dims;if(t.length<2)throw new Error("DFT input must have at least 2 dimensions.");let n=t[t.length-1];if(n!==1&&n!==2)throw new Error("DFT input's innermost dimension must be 1 (real) or 2 (complex).")},jf=(e,t)=>{Dl(e.inputs);let n=e.inputs[0],r=n.dims.length,i=t.inverse!==0,a=t.onesided!==0,s=bi(e.inputs[1]);if(s!==void 0&&s<=0)throw new Error("dft_length must be greater than zero.");let u=M.normalizeAxis(bi(e.inputs[2])??t.axis,r);if(u===r-1)throw new Error("DFT axis must refer to a signal dimension, not the innermost (real/imaginary) dimension.");if(i&&a&&n.dims[r-1]!==2)throw new Error("Inverse one-sided DFT (IRFFT) requires complex-valued input (innermost dimension 2).");let l=Rl(n,u,i,a,s);if(l.length<=0)throw new Error(`Invalid DFT length: ${l.length}`);let c=l.length<=dn&&mi(l.length)!==void 0?Bl(l):Nl(l);e.compute(c,{inputs:[0]})},Kf=e=>fe({axis:e.axis??1,inverse:e.inverse??0,onesided:e.onesided??0})}),jn,cn,wi,Ul,Pl,Ll,ql,$i,Wl,Xf,Yf,Hy=U(()=>{"use strict";J(),ne(),Se(),re(),jn="[a-zA-Z]|\\.\\.\\.",cn="("+jn+")+",wi="^"+cn+"$",Ul="("+cn+",)*"+cn,Pl="^"+Ul+"$",Ll=class{constructor(e=-1){this.symbolToIndices=new Map,this.inputIndex=e}addSymbol(e,t){let n=this.symbolToIndices.get(e);n===void 0?n=[t]:n.push(t),this.symbolToIndices.set(e,n)}},ql=class{constructor(e,t){this.equation=t,this.hasEllipsis=!1,this.symbolToInfo=new Map,this.lhs=new Array,this.outputDims=[];let[n,r]=t.includes("->")?t.split("->",2):[t,""];if(!n.match(RegExp(Pl)))throw new Error("Invalid LHS term");if(n.split(",").forEach((i,a)=>{let s=e[a].dims.slice();if(!i.match(RegExp(wi)))throw new Error("Invalid LHS term");let u=this.processTerm(i,!0,s,a);this.lhs.push(u)}),r==="")r+=[...this.symbolToInfo.entries()].filter(([i,a])=>a.count===1||i==="...").map(([i])=>i).join("");else if(!r.match(RegExp(cn)))throw new Error("Invalid RHS");r.match(RegExp(jn,"g"))?.forEach(i=>{if(i==="...")this.outputDims=this.outputDims.concat(this.ellipsisDims);else{let a=this.symbolToInfo.get(i);if(a===void 0)throw new Error("Invalid RHS symbol");this.outputDims.push(a.dimValue)}}),this.rhs=this.processTerm(r,!1,this.outputDims)}addSymbol(e,t,n){let r=this.symbolToInfo.get(e);if(r!==void 0){if(r.dimValue!==t&&r.count!==1)throw new Error("Dimension mismatch");r.count++,r.inputIndices.push(n)}else r={count:1,dimValue:t,inputIndices:[n]};this.symbolToInfo.set(e,r)}processTerm(e,t,n,r=-1){let i=n.length,a=!1,s=[],u=0;if(!e.match(RegExp(wi))&&!t&&e!=="")throw new Error("Invalid LHS term");let l=e.match(RegExp(jn,"g")),c=new Ll(r);return l?.forEach((f,p)=>{if(f==="..."){if(a)throw new Error("Only one ellipsis is allowed per input term");a=!0;let g=i-l.length+1;if(g<0)throw new Error("Ellipsis out of bounds");if(s=n.slice(u,u+g),this.hasEllipsis){if(this.ellipsisDims.length!==s.length||this.ellipsisDims.toString()!==s.toString())throw new Error("Ellipsis dimensions mismatch")}else if(t)this.hasEllipsis=!0,this.ellipsisDims=s;else throw new Error("Ellipsis must be specified in the LHS");for(let _=0;_<s.length;_++){let y=String.fromCharCode(48+_);c.addSymbol(y,p+_),this.addSymbol(y,n[u++],r)}}else c.addSymbol(f,p+(this.hasEllipsis?this.ellipsisDims.length-1:0)),this.addSymbol(f,n[u++],r)}),c}},$i=e=>e+"_max",Wl=(e,t,n,r)=>{let i=e.map(c=>c.length).map((c,f)=>R(`input${f}`,t,c)),a=M.size(r),s=F("output",t,r.length),u=[...n.symbolToInfo.keys()].filter(c=>!n.rhs.symbolToIndices.has(c)),l=c=>{let f=[],p="var prod = 1.0;",g="var sum = 0.0;",_="sum += prod;",y=[],w=[],k=[],x=[],b=n.symbolToInfo.size===n.rhs.symbolToIndices.size;n.symbolToInfo.forEach((S,E)=>{if(n.rhs.symbolToIndices.has(E)){let A=n.rhs.symbolToIndices.get(E)?.[0];A!==void 0&&n.lhs.forEach((z,v)=>{if(S.inputIndices.includes(v)){let D=z.symbolToIndices.get(E);if(D===void 0)throw new Error("Invalid symbol error");D.forEach(q=>{f.push(`${i[v].indicesSet(`input${v}Indices`,q,s.indicesGet("outputIndices",A))}`)})}})}else n.lhs.forEach((A,z)=>{if(S.inputIndices.includes(z)){let v=A.symbolToIndices.get(E);if(v===void 0)throw new Error("Invalid symbol error");v.forEach(D=>{y.push(`${i[z].indicesSet(`input${z}Indices`,D,`${E}`)}`)}),x.push(`prod *= ${i[z].getByIndices(`input${z}Indices`)};`)}}),w.push(`for(var ${E}: u32 = 0; ${E} < uniforms.${$i(E)}; ${E}++) {`),k.push("}")});let T=b?[...f,`let sum = ${i.map((S,E)=>S.getByIndices(`input${E}Indices`)).join(" * ")};`]:[...f,g,...w,...y,p,...x,_,...k];return`
            ${c.registerUniforms(u.map(S=>({name:`${$i(S)}`,type:"u32"}))).registerUniform("outputSize","u32").declareVariables(...i,s)}

            ${c.mainStart()}
            ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
            var outputIndices = ${s.offsetToIndices("global_idx")};
            ${i.map((S,E)=>`var input${E}Indices: ${i[E].type.indices};`).join(`
`)}
            ${T.join(`
`)};
            ${s.setByOffset("global_idx","sum")};
          }`};return{name:"Einsum",shaderCache:{hint:n.equation,inputDependencies:e.map(()=>"rank")},getRunData:()=>{let c=u.filter(p=>n.symbolToInfo.has(p)).map(p=>({type:12,data:n.symbolToInfo.get(p)?.dimValue||0}));c.push({type:12,data:a});let f=e.map((p,g)=>[...X(p)]).reduce((p,g)=>p.concat(g),c);return f.push(...X(r)),{outputs:[{dims:r,dataType:t}],dispatchGroup:{x:Math.ceil(a/64)},programUniforms:f}},getShaderSource:l}},Xf=(e,t)=>{let n=new ql(e.inputs,t.equation),r=n.outputDims,i=e.inputs.map((a,s)=>a.dims);e.compute(Wl(i,e.inputs[0].dataType,n,r))},Yf=e=>{let t=e.equation.replace(/\s+/g,"");return fe({equation:t})}}),Gl,xi,Fl,Vl,Zf,jy=U(()=>{"use strict";J(),ne(),re(),Gl=e=>{if(!e||e.length!==2)throw new Error("Expand requires 2 input.");let t=e[0].dims,n=Array.from(e[1].getBigInt64Array(),Number),r=n.length<t.length?0:n.length-t.length,i=t.length<n.length?0:t.length-n.length;for(;r<n.length&&i<t.length;++r,++i)if(n[r]!==t[i]&&n[r]!==1&&t[i]!==1)throw new Error("Expand requires shape to be broadcastable to input")},xi=(e,t)=>{let n=e.length-t.length,r=[];for(let i=0;i<n;++i)r.push(e[i]);for(let i=0;i<t.length;++i)r.push(t[i]===1?e[i+n]:t[i]);return r},Fl=(e,t)=>e.length>t.length?xi(e,t):xi(t,e),Vl=e=>{let t=e[0].dims,n=Array.from(e[1].getBigInt64Array(),Number),r=Fl(t,n),i=e[0].dataType,a=i===9||M.size(t)===1,s=i===9||t.length>0&&t[t.length-1]%4===0?4:1,u=a||r.length>0&&r[r.length-1]%4===0?4:1,l=Math.ceil(M.size(r)/u),c=p=>{let g=R("input",i,t.length,s),_=F("output",i,r.length,u),y;if(i===9){let w=(k,x,b="")=>`
          let outputIndices${x} = ${_.offsetToIndices(`outputOffset + ${x}u`)};
          let offset${x} = ${g.broadcastedIndicesToOffset(`outputIndices${x}`,_)};
          let index${x} = offset${x} / 4u;
          let component${x} = offset${x} % 4u;
          ${k}[${x}] = ${b}(${g.getByOffset(`index${x}`)}[component${x}]);
        `;y=`
        let outputOffset = global_idx * ${u};
        var data = vec4<u32>(0);
        ${w("data",0,"u32")}
        ${w("data",1,"u32")}
        ${w("data",2,"u32")}
        ${w("data",3,"u32")}
        ${_.setByOffset("global_idx","data")}
      }`}else y=`
        let outputIndices = ${_.offsetToIndices(`global_idx * ${u}`)};
        let inputOffset = ${g.broadcastedIndicesToOffset("outputIndices",_)};
        let data = ${_.type.value}(${g.getByOffset(`inputOffset / ${s}`)});
        ${_.setByOffset("global_idx","data")}
      }`;return`
    ${p.registerUniform("vec_size","u32").declareVariables(g,_)}
    ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
    ${y}`},f=[{type:12,data:l},...X(t,r)];return{name:"Expand",shaderCache:{hint:`${r.length};${s}${u}`,inputDependencies:["rank"]},getShaderSource:c,getRunData:()=>({outputs:[{dims:r,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:f})}},Zf=e=>{Gl(e.inputs),e.compute(Vl(e.inputs),{inputs:[0]})}}),Hl,Qf,Ky=U(()=>{"use strict";J(),ne(),re(),ba(),Hl=e=>{let t=e[0].dataType,n=M.size(e[0].dims),r=M.size(e[1].dims),i=r%4===0,a=s=>{let u=R("x",t,[1],4),l=R("bias",t,[1],4),c=F("y",t,[1],4),f=[{name:"output_vec_size",type:"u32"},{name:"bias_size",type:"u32"}],p=_=>`
      let bias${_}_offset: u32 = (global_idx * 4 + ${_}) % uniforms.bias_size;
      let bias${_} = ${l.getByOffset(`bias${_}_offset / 4`)}[bias${_}_offset % 4];`,g=i?`
      let bias = ${l.getByOffset("global_idx % (uniforms.bias_size / 4)")};`:`${p(0)}${p(1)}${p(2)}${p(3)}
      let bias = ${u.type.value}(bias0, bias1, bias2, bias3);`;return`${s.registerUniforms(f).declareVariables(u,l,c)}

    ${Ki(Ie(t))}

    ${s.mainStart(Yt)}
      ${s.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_vec_size")}

      let x = ${u.getByOffset("global_idx")};
      ${g}
      let x_in = x + bias;
      ${c.setByOffset("global_idx",Xi("x_in"))}
    }`};return{name:"FastGeluWithBias",shaderCache:{hint:`${i}`,inputDependencies:["type","type"]},getShaderSource:a,getRunData:s=>({outputs:[{dims:s[0].dims,dataType:s[0].dataType}],programUniforms:[{type:12,data:Math.ceil(n/4)},{type:12,data:r}],dispatchGroup:{x:Math.ceil(n/Yt/4)}})}},Qf=e=>{e.inputs.length<2||M.size(e.inputs[1].dims)===0?gf(e):e.compute(Hl(e.inputs))}}),jl,Kl,Jf,eh,Xy=U(()=>{"use strict";J(),ne(),Se(),re(),jl=e=>{if(!e||e.length!==2)throw new Error("Gather requires 2 inputs.")},Kl=(e,t)=>{let n=e[0].dims,r=e[1].dims,i=n.length,a=M.normalizeAxis(t.axis,i),s=n.slice(0);s.splice(a,1,...r);let u=n[a],l=e[0].dataType===9?4:1,c=Math.ceil(M.size(s)/l),f=[{type:12,data:c},{type:6,data:u},{type:12,data:a},...X(e[0].dims,e[1].dims,s)],p=g=>{let _=R("data",e[0].dataType,e[0].dims.length,l),y=R("inputIndices",e[1].dataType,e[1].dims.length),w=F("output",e[0].dataType,s.length,l),k=b=>{let T=r.length,S=`var indicesIndices${b}  = ${y.type.indices}(0);`;for(let E=0;E<T;E++)S+=`${T>1?`indicesIndices${b}[${E}]`:`indicesIndices${b}`} = ${s.length>1?`outputIndices${b}[uniforms.axis + ${E}]`:`outputIndices${b}`};`;S+=`
          var idx${b} = ${y.getByIndices(`indicesIndices${b}`)};
          if (idx${b} < 0) {
            idx${b} = idx${b} + uniforms.axisDimLimit;
          }
          var dataIndices${b} : ${_.type.indices};
        `;for(let E=0,A=0;E<i;E++)E===a?(S+=`${i>1?`dataIndices${b}[${E}]`:`dataIndices${b}`} = u32(idx${b});`,A+=T):(S+=`${i>1?`dataIndices${b}[${E}]`:`dataIndices${b}`} = ${s.length>1?`outputIndices${b}[${A}]`:`outputIndices${b}`};`,A++);return S},x;if(e[0].dataType===9){let b=(T,S,E="")=>`
          let outputIndices${S} = ${w.offsetToIndices(`outputOffset + ${S}u`)};
          ${k(S)};
          let offset${S} = ${_.indicesToOffset(`dataIndices${S}`)};
          let index${S} = offset${S} / 4u;
          let component${S} = offset${S} % 4u;
          ${T}[${S}] = ${E}(${_.getByOffset(`index${S}`)}[component${S}]);
        `;x=`
        let outputOffset = global_idx * ${l};
        var value = vec4<u32>(0);
        ${b("value",0,"u32")}
        ${b("value",1,"u32")}
        ${b("value",2,"u32")}
        ${b("value",3,"u32")}
        ${w.setByOffset("global_idx","value")}
      `}else x=`
      let outputIndices = ${w.offsetToIndices("global_idx")};
      ${k("")};
      let value = ${_.getByIndices("dataIndices")};
      ${w.setByOffset("global_idx","value")};
      `;return`
      ${g.registerUniform("outputSize","u32").registerUniform("axisDimLimit","i32").registerUniform("axis","u32").declareVariables(_,y,w)}
      ${g.mainStart()}
        ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        ${x}
      }`};return{name:"Gather",shaderCache:{hint:t.cacheKey,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:s,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:f}),getShaderSource:p}},Jf=e=>fe({axis:e.axis}),eh=(e,t)=>{let n=e.inputs;jl(n),e.compute(Kl(e.inputs,t))}}),Xl,th,nh,Yy=U(()=>{"use strict";J(),ne(),re(),Xl=(e,t,n,r,i,a,s,u,l)=>{let c=[{type:12,data:a},{type:12,data:r},{type:12,data:i},{type:12,data:n},{type:12,data:s},{type:12,data:u},{type:12,data:l}],f=[a];c.push(...X(t.dims,f));let p=g=>{let _=R("indices_data",t.dataType,t.dims.length),y=F("input_slice_offsets_data",12,1,1),w=[_,y],k=[{name:"output_size",type:"u32"},{name:"batch_dims",type:"u32"},{name:"input_dims",type:"u32",length:i.length},{name:"sizes_from_slice_dims_data",type:"u32",length:n.length},{name:"num_slices_per_batch",type:"u32"},{name:"input_batch_stride",type:"u32"},{name:"num_slice_dims",type:"u32"}];return`
  ${g.registerUniforms(k).declareVariables(...w)}
  ${g.mainStart()}
    ${g.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let batch_idx = global_idx / uniforms.num_slices_per_batch;
    let base_offset = batch_idx * uniforms.input_batch_stride;

    let slice_indices_base_offset = global_idx * uniforms.num_slice_dims;
    var relative_slice_offset = 0;
    for (var dim_idx = 0u; dim_idx < uniforms.num_slice_dims; dim_idx ++) {
      var index = i32(indices_data[dim_idx + slice_indices_base_offset].x);
      let input_dim_idx = uniforms.batch_dims + dim_idx;
      if (index < 0) {
        ${i.length===1?"index += i32(uniforms.input_dims);":"index += i32(uniforms.input_dims[input_dim_idx]);"}
      }
      ${n.length===1?"relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data);":"relative_slice_offset += index * i32(uniforms.sizes_from_slice_dims_data[dim_idx]);"}
    }

    input_slice_offsets_data[global_idx] =  base_offset + u32(relative_slice_offset);
  }`};return e.compute({name:"computeSliceOffsets",shaderCache:{hint:`${i.length}_${n.length}`,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:f,dataType:e.inputs[1].dataType}],dispatchGroup:{x:Math.ceil(a/64)},programUniforms:c}),getShaderSource:p},{inputs:[t],outputs:[-1]})[0]},th=(e,t)=>{let n=e.inputs,r=n[0].dims,i=n[0].dataType,a=n[1].dims,s=a[a.length-1],u=M.sizeToDimension(a,a.length-1),l=M.sizeFromDimension(r,t.batchDims+s),c=M.sizeToDimension(r,t.batchDims),f=M.sizeFromDimension(r,t.batchDims),p=u/c,g=new Array(s),_=l;for(let S=0;S<s;++S)g[s-1-S]=_,_*=r[t.batchDims+s-1-S];let y=Xl(e,n[1],g,t.batchDims,r,u,p,f,s),w=t.batchDims+s;if(w>r.length)throw new Error("last dimension of indices must not be larger than rank of input tensor");let k=a.slice(0,-1).concat(r.slice(w)),x=M.size(k),b=[{type:12,data:x},{type:12,data:l},...X(n[0].dims,y.dims,k)],T=S=>{let E=R("data",n[0].dataType,n[0].dims.length),A=R("slice_offsets",12,y.dims.length),z=F("output",n[0].dataType,k.length);return`
          ${S.registerUniform("output_size","u32").registerUniform("slice_size","u32").declareVariables(E,A,z)}
            ${S.mainStart()}
            ${S.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let slice_offset = slice_offsets[global_idx / uniforms.slice_size];
          output[global_idx] = data[u32(slice_offset) + global_idx % uniforms.slice_size];
        }`};e.compute({name:"GatherND",shaderCache:{hint:t.cacheKey,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:k,dataType:i}],dispatchGroup:{x:Math.ceil(x/64)},programUniforms:b}),getShaderSource:T},{inputs:[n[0],y]})},nh=e=>({batchDims:e.batch_dims,cacheKey:""})}),Yl,Zl,rh,ih,Zy=U(()=>{"use strict";J(),ne(),Se(),re(),Yl=(e,t)=>{if(e.length<3||e.length>4)throw new Error("GatherBlockQuantized requires 3 or 4 inputs.");let n=M.normalizeAxis(t.quantizeAxis,e[0].dims.length),r=t.blockSize,i=e[0],a=e[2],s=e.length===4?e[3]:void 0;if(a.dims.length!==i.dims.length||!i.dims.map((u,l)=>l===n?Math.ceil(u/r)===a.dims[l]:u===a.dims[l]).reduce((u,l)=>u&&l,!0))throw new Error("Scales must have the same rank as the input tensor and the dims should match except on gatherAxis.");if(s){if(s.dataType!==i.dataType)throw new Error("Zero point must have the same data type as the input tensor.");if(s.dims.length!==a.dims.length||!s.dims.map((u,l)=>u===a.dims[l]).reduce((u,l)=>u&&l,!0))throw new Error("Zero point must have the same rank as the input tensor and the dims should match except on quantizeAxis.")}},Zl=(e,t)=>{let n=e[0].dims,r=e[1].dims,i=n.length,a=M.normalizeAxis(t.gatherAxis,i),s=M.normalizeAxis(t.quantizeAxis,i),u=n.slice(0);u.splice(a,1,...r);let l=M.size(u),c=e[2].dataType,f=e[0].dataType===22,p=[{type:12,data:l},{type:12,data:s},{type:12,data:a},{type:12,data:t.blockSize},...X(...e.map((_,y)=>_.dims),u)],g=_=>{let y=R("data",e[0].dataType,e[0].dims.length),w=R("inputIndices",e[1].dataType,e[1].dims.length),k=R("scales",e[2].dataType,e[2].dims.length),x=e.length>3?R("zeroPoint",e[3].dataType,e[3].dims.length):void 0,b=F("output",c,u.length),T=[y,w,k];x&&T.push(x);let S=[{name:"output_size",type:"u32"},{name:"quantize_axis",type:"u32"},{name:"gather_axis",type:"u32"},{name:"block_size",type:"u32"}];return`
        ${_.registerUniforms(S).declareVariables(...T,b)}
        ${_.mainStart()}
        let output_indices = ${b.offsetToIndices("global_idx")};
        var indices_indices = ${w.type.indices}(0);
        ${r.length>1?`
          for (var i: u32 = 0; i < ${r.length}; i++) {
            let index = ${b.indicesGet("output_indices","uniforms.gather_axis + i")};
            ${w.indicesSet("indices_indices","i","index")};
          }`:`indices_indices = ${b.indicesGet("output_indices","uniforms.gather_axis")};`};
        var data_indices = ${y.type.indices}(0);
        for (var i: u32 = 0; i < uniforms.gather_axis; i++) {
          let index = ${b.indicesGet("output_indices","i")};
          ${y.indicesSet("data_indices","i","index")};
        }
        var index_from_indices = ${w.getByIndices("indices_indices")};
        if (index_from_indices < 0) {
          index_from_indices += ${n[a]};
        }
        ${y.indicesSet("data_indices","uniforms.gather_axis","u32(index_from_indices)")};
        for (var i = uniforms.gather_axis + 1; i < ${u.length}; i++) {
          let index = ${b.indicesGet("output_indices",`i + ${r.length} - 1`)};
          ${y.indicesSet("data_indices","i","index")};
        }
        let data_offset = ${y.indicesToOffset("data_indices")};
        let data_index = data_offset % 8;
        // Convert 4-bit packed data to 8-bit packed data.
        let packed_4bit_quantized_data = ${y.getByOffset("data_offset / 8")};
        let packed_8bit_quantized_data = (packed_4bit_quantized_data >> (4 * (data_index % 2))) & 0x0f0f0f0f;
        let quantized_data_vec = ${f?"unpack4xI8":"unpack4xU8"}(u32(packed_8bit_quantized_data));
        let quantized_data = quantized_data_vec[data_index / 2];
        var scale_indices = data_indices;
        let quantize_axis_index = ${k.indicesGet("data_indices","uniforms.quantize_axis")} / uniforms.block_size;
        ${k.indicesSet("scale_indices","uniforms.quantize_axis","quantize_axis_index")};
        var scale = ${k.getByIndices("scale_indices")};
        ${x?`
              let zero_point_indices = scale_indices;
              let zero_point_offset = ${x.indicesToOffset("zero_point_indices")};
              let zero_point_index = zero_point_offset % 8;
              let packed_4bit_zero_points = ${x.getByOffset("zero_point_offset / 8")};
              let packed_8bit_zero_points = (packed_4bit_zero_points >> (4 * (zero_point_index % 2))) & 0x0f0f0f0f;
              let zero_point_vec = ${f?"unpack4xI8":"unpack4xU8"}(u32(packed_8bit_zero_points));
              let zero_point = zero_point_vec[zero_point_index / 2];`:"var zero_point = 0"};
        let dequantized_data = ${Ie(c)}(quantized_data - zero_point) * scale;
        ${b.setByOffset("global_idx","dequantized_data")};
    }`};return{name:"GatherBlockQuantized",shaderCache:{hint:`${t.cacheKey};${e.filter((_,y)=>y!==1).map(_=>_.dims.join("_")).join(";")}`,inputDependencies:Array.from({length:e.length},(_,y)=>"rank")},getRunData:()=>({outputs:[{dims:u,dataType:c}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:p}),getShaderSource:g}},rh=(e,t)=>{let n=e.inputs;Yl(n,t),e.compute(Zl(e.inputs,t))},ih=e=>fe({blockSize:e.blockSize,gatherAxis:e.gatherAxis,quantizeAxis:e.quantizeAxis})}),Ql,Jl,ah,sh,Qy=U(()=>{"use strict";J(),ne(),Se(),re(),Ql=e=>{if(!e||e.length!==2)throw new Error("GatherElements requires 2 inputs.");if(e[0].dims.length<1)throw new Error("GatherElements requires that the data input be rank >= 1.");if(e[0].dims.length!==e[1].dims.length)throw new Error(`GatherElements requires that the data input and
                     indices input tensors be of same rank.`)},Jl=(e,t)=>{let n=e[0].dims,r=e[0].dataType,i=n.length,a=e[1].dims,s=e[1].dataType,u=M.normalizeAxis(t.axis,i),l=n[u],c=a.slice(0),f=M.size(c),p=R("input",r,i),g=R("indicesInput",s,a.length),_=F("output",r,c.length),y=[{type:12,data:f},{type:6,data:l},{type:12,data:u}];return y.push(...X(n,a,c)),{name:"GatherElements",shaderCache:{inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:c,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(f/64)},programUniforms:y}),getShaderSource:w=>`
      ${w.registerUniform("outputSize","u32").registerUniform("axisDimLimit","i32").registerUniform("axis","u32").declareVariables(p,g,_)}
      ${w.mainStart()}
      ${w.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

      let outputIndices = ${_.offsetToIndices("global_idx")};

      var idx = ${g.getByOffset("global_idx")};
      if (idx < 0) {
        idx = idx + uniforms.axisDimLimit;
      }
      var inputIndices = ${p.type.indices}(outputIndices);
      ${p.indicesSet("inputIndices","uniforms.axis","u32(idx)")};
      let value = ${p.getByIndices("inputIndices")};

      ${_.setByOffset("global_idx","value")};
  }`}},ah=e=>fe({axis:e.axis}),sh=(e,t)=>{let n=e.inputs;Ql(n),e.compute(Jl(e.inputs,t))}}),ed,td,oh,uh,Jy=U(()=>{"use strict";J(),ne(),re(),ed=e=>{if(!e)throw new Error("Input is missing");if(e.length<2||e.length>3)throw new Error("Invaid input number.");if(e.length===3&&e[2].dims.length>2)throw new Error("Invalid input shape of C");if(e[0].dataType!==e[1].dataType||e.length===3&&e[0].dataType!==e[2].dataType)throw new Error("Input types are mismatched")},td=(e,t)=>{let n=e[0].dims.slice(),r=e[1].dims.slice(),[i,a,s]=tp.getShapeOfGemmResult(n,t.transA,r,t.transB,e.length===3?e[2].dims:void 0),u=[i,a];if(!u)throw new Error("Can't use gemm on the given tensors");let l=16,c=Math.ceil(a/l),f=Math.ceil(i/l),p=!0,g=M.size(u),_=[{type:12,data:p?c:g},{type:12,data:i},{type:12,data:a},{type:12,data:s},{type:1,data:t.alpha},{type:1,data:t.beta}],y=["type","type"];e.length===3&&(_.push(...X(e[2].dims)),y.push("rank")),_.push(...X(u));let w=x=>{let b="";t.transA&&t.transB?b="value += a[k * uniforms.M + m] * b[n * uniforms.K + k];":t.transA&&!t.transB?b="value += a[k * uniforms.M + m] * b[k * uniforms.N + n];":!t.transA&&t.transB?b="value += a[m * uniforms.K + k] * b[n * uniforms.K + k];":!t.transA&&!t.transB&&(b="value += a[m * uniforms.K + k] * b[k * uniforms.N + n];");let T=t.alpha===1?"":"value *= uniforms.alpha;",S=R("a",e[0].dataType,e[0].dims),E=R("b",e[1].dataType,e[1].dims),A=S.type.value,z=null,v=[S,E];e.length===3&&(z=R("c",e[2].dataType,e[2].dims.length),v.push(z));let D=F("output",e[0].dataType,u.length);v.push(D);let q=[{name:"output_size",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"},{name:"alpha",type:"f32"},{name:"beta",type:"f32"}];return`
  ${x.registerUniforms(q).declareVariables(...v)}

  ${x.mainStart()}
    ${x.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

    let m = global_idx / uniforms.N;
    let n = global_idx % uniforms.N;

    var value = ${A}(0);
    for (var k: u32 = 0u; k < uniforms.K; k++) {
      ${b}
    }

    ${T}
    ${z!=null?`let cOffset = ${z.broadcastedIndicesToOffset("vec2(m, n)",D)}; value += ${A}(uniforms.beta) * ${z.getByOffset("cOffset")};`:""}
    output[global_idx] = value;
  }`},k=x=>{let b=R("a",e[0].dataType,e[0].dims),T=R("b",e[1].dataType,e[1].dims),S=null,E=[b,T];e.length===3&&(S=R("c",e[2].dataType,e[2].dims.length),E.push(S));let A=F("output",e[0].dataType,u.length);E.push(A);let z=[{name:"num_tile_n",type:"u32"},{name:"M",type:"u32"},{name:"N",type:"u32"},{name:"K",type:"u32"},{name:"alpha",type:"f32"},{name:"beta",type:"f32"}],v="",D="";t.transA&&t.transB?(D=`
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${b.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${T.type.value}(0);
      }
      `,v="value += tile_a[k][local_id.y] * tile_b[local_id.x][k];"):t.transA&&!t.transB?(D=`
      var col = tile_row_start + local_id.x;
      var row = k_start + local_id.y;
      if (col < uniforms.M && row < uniforms.K) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.M + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${b.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${T.type.value}(0);
      }
      `,v="value += tile_a[k][local_id.y] * tile_b[k][local_id.x];"):!t.transA&&t.transB?(D=`
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${b.type.value}(0);
      }

      col = k_start + local_id.x;
      row = tile_col_start + local_id.y;
      if (col < uniforms.K && row < uniforms.N) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.K + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${T.type.value}(0);
      }
      `,v="value += tile_a[local_id.y][k] * tile_b[local_id.x][k];"):!t.transA&&!t.transB&&(D=`
      var col = k_start + local_id.x;
      var row = tile_row_start + local_id.y;
      if (col < uniforms.K && row < uniforms.M) {
        tile_a[local_id.y][local_id.x] = a[row * uniforms.K + col];
      } else {
        tile_a[local_id.y][local_id.x] = ${b.type.value}(0);
      }

      col = tile_col_start + local_id.x;
      row = k_start + local_id.y;
      if (col < uniforms.N && row < uniforms.K) {
        tile_b[local_id.y][local_id.x] = b[row * uniforms.N + col];
      } else {
        tile_b[local_id.y][local_id.x] = ${T.type.value}(0);
      }
      `,v="value += tile_a[local_id.y][k] * tile_b[k][local_id.x];");let q=t.alpha===1?"":"value *= uniforms.alpha;";return`
  ${x.registerUniforms(z).declareVariables(...E)}
  var<workgroup> tile_a: array<array<${b.type.storage}, ${l}>, ${l}>;
  var<workgroup> tile_b: array<array<${T.type.storage}, ${l}>, ${l}>;
  ${x.mainStart([l,l,1])}
    let tile_col_start = (workgroup_index % uniforms.num_tile_n) * ${l};
    let tile_row_start = (workgroup_index / uniforms.num_tile_n) * ${l};
    let num_tiles = (uniforms.K - 1) / ${l} + 1;
    var k_start = 0u;
    var value = ${A.type.value}(0);
    for (var t: u32 = 0u; t < num_tiles; t++) {
      ${D}
      k_start = k_start + ${l};
      workgroupBarrier();

      for (var k: u32 = 0u; k < ${l}; k++) {
        ${v}
      }
      workgroupBarrier();
    }

    ${q}
    let m = tile_row_start + local_id.y;
    let n = tile_col_start + local_id.x;
    ${S!=null?`let cOffset = ${S.broadcastedIndicesToOffset("vec2(m, n)",A)}; value += ${A.type.value}(uniforms.beta) * ${S.getByOffset("cOffset")};`:""}
    if (m < uniforms.M && n < uniforms.N) {
      output[m * uniforms.N + n] = value;
    }
  }`};return p?{name:"GemmShared",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:u,dataType:e[0].dataType}],dispatchGroup:{x:c*f},programUniforms:_}),getShaderSource:k}:{name:"Gemm",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:u,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:_}),getShaderSource:w}},oh=e=>{let t=e.transA,n=e.transB,r=e.alpha,i=e.beta;return{transA:t,transB:n,alpha:r,beta:i,cacheKey:`${e.transA};${e.transB};${e.alpha===1}`}},uh=(e,t)=>{ed(e.inputs),e.compute(td(e.inputs,t))}}),Je,at,At,Ct,nd,rd,id,ad,sd,od,ud,ld,lh,dh,e_=U(()=>{"use strict";J(),ne(),Se(),re(),[Je,at,At,Ct]=[0,1,2,3],nd=e=>{if(e[0].dims.length!==4)throw new Error("only 4-D tensor is supported.");if(e[0].dims.length!==e[1].dims.length)throw new Error("input dimensions must be equal to grid dimensions");if(e[0].dims.length-2!==e[1].dims[e[1].dims.length-1])throw new Error(`last dimension of grid must be equal to ${e[0].dims.length-2}`);if(e[0].dims[0]!==e[1].dims[0])throw new Error("grid batch size must match input batch size")},rd=`
  fn gs_get_cubic_coeffs(x: f32) -> vec4<f32> {
    let cubic_alpha = -0.75f;
    let x_abs = abs(x);
    var coeffs: vec4<f32>;
    coeffs[0] = (((cubic_alpha * (x_abs + 1) - 5 * cubic_alpha) * (x_abs + 1) + 8 * cubic_alpha) * (x_abs + 1) - 4 * cubic_alpha);
    coeffs[1] = (((cubic_alpha + 2) * x_abs - (cubic_alpha + 3)) * x_abs * x_abs + 1);
    coeffs[2] = (((cubic_alpha + 2) * (1 - x_abs) - (cubic_alpha + 3)) * (1 - x_abs) * (1 - x_abs) + 1);
    coeffs[3] = (((cubic_alpha * (2 - x_abs) - 5 * cubic_alpha) * (2 - x_abs) + 8 * cubic_alpha) * (2 - x_abs) - 4 * cubic_alpha);
    return coeffs;
  }
`,id=e=>`
  fn gs_bicubic_interpolate(p: mat4x4<${e}>, x: f32, y: f32) -> ${e} {
    var v: vec4<f32>;
    var coeffs = gs_get_cubic_coeffs(x);
    for (var i = 0; i < 4; i++) {
      v[i] = coeffs[0] * p[i][0] + coeffs[1] * p[i][1] + coeffs[2] * p[i][2] + coeffs[3] * p[i][3];
    }
    coeffs = gs_get_cubic_coeffs(y);
    let pixel = ${e}(coeffs[0] * v[0] + coeffs[1] * v[1] + coeffs[2] * v[2] + coeffs[3] * v[3]);
    return pixel;
  }
`,ad=e=>`
  fn gs_denormalize(n: f32, length: i32) -> f32 {
    ${e.alignCorners===0?`
    // alignCorners: false => [-1, 1] to [-0.5, length - 0.5]
    return ((n + 1.0) * f32(length) - 1.0) / 2.0;
    `:`
    // alignCorners: true => [-1, 1] to [0, length - 1]
    return (n + 1.0) / 2.0 * (f32(length - 1));
    `}
  }
`,sd=e=>`
  ${e.paddingMode==="reflection"?`
      fn gs_reflect(x: i32, x_min: f32, x_max: f32) -> u32 {
        var dx = 0.0;
        var fx = f32(x);
        let range = x_max - x_min;
        if (fx < x_min) {
          dx = x_min - fx;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_min + r;
          } else {
            fx = x_max - r;
          }
        } else if (fx > x_max) {
          dx = fx - x_max;
          let n = u32(dx / range);
          let r = dx - f32(n) * range;
          if (n % 2 == 0) {
            fx = x_max - r;
          } else {
            fx = x_min + r;
          }
        }
        return u32(fx);
      }`:""}
`,od=(e,t,n)=>`
  fn pixel_at_grid(r: i32, c: i32, H: i32, W: i32, batch: u32, channel: u32, border: vec4<f32>) -> ${t} {
     var pixel = ${t}(0);
     var indices = vec4<u32>(0);
     indices[${Je}] = batch;
     indices[${at}] = channel;`+(()=>{switch(n.paddingMode){case"zeros":return`
          if (r >= 0 && r < H && c >=0 && c < W) {
            indices[${At}] = u32(r);
            indices[${Ct}] = u32(c);
          } else {
            return ${t}(0);
          }
        `;case"border":return`
          indices[${At}] = u32(clamp(r, 0, H - 1));
          indices[${Ct}] = u32(clamp(c, 0, W - 1));
        `;case"reflection":return`
          indices[${At}] = gs_reflect(r, border[1], border[3]);
          indices[${Ct}] = gs_reflect(c, border[0], border[2]);
        `;default:throw new Error(`padding mode ${n.paddingMode} is not supported`)}})()+`
    return ${e.getByIndices("indices")};
  }
`,ud=(e,t,n)=>(()=>{switch(n.mode){case"nearest":return`
          let result = pixel_at_grid(i32(round(y)), i32(round(x)), H_in, W_in, indices[${Je}], indices[${at}], border);
        `;case"bilinear":return`
          let x1 = i32(floor(x));
          let y1 = i32(floor(y));
          let x2 = x1 + 1;
          let y2 = y1 + 1;

          let p11 = pixel_at_grid(y1, x1, H_in, W_in, indices[${Je}], indices[${at}], border);
          let p12 = pixel_at_grid(y1, x2, H_in, W_in, indices[${Je}], indices[${at}], border);
          let p21 = pixel_at_grid(y2, x1, H_in, W_in, indices[${Je}], indices[${at}], border);
          let p22 = pixel_at_grid(y2, x2, H_in, W_in, indices[${Je}], indices[${at}], border);

          let dx2 = ${t}(f32(x2) - x);
          let dx1 = ${t}(x - f32(x1));
          let dy2 = ${t}(f32(y2) - y);
          let dy1 = ${t}(y - f32(y1));
          let result = dy2 * (dx2 * p11 + dx1 * p12) + dy1 * (dx2 * p21 + dx1 * p22);
        `;case"bicubic":return`
          let x0 = i32(floor(x)) - 1;
          let y0 = i32(floor(y)) - 1;
          var p: mat4x4<${t}>;
          for (var h = 0; h < 4; h++) {
            for (var w = 0; w < 4; w++) {
              p[h][w] = pixel_at_grid(h + y0, w + x0, H_in, W_in, indices[${Je}], indices[${at}], border);
            }
          }

          let dx = x - f32(x0 + 1);
          let dy = y - f32(y0 + 1);
          let result = gs_bicubic_interpolate(p, dx, dy);
        `;default:throw new Error(`mode ${n.mode} is not supported`)}})()+`${e.setByOffset("global_idx","result")}`,ld=(e,t)=>{let n=R("x",e[0].dataType,e[0].dims.length),r=[e[1].dims[0],e[1].dims[1],e[1].dims[2]],i=R("grid",e[1].dataType,r.length,2),a=[e[0].dims[0],e[0].dims[1],e[1].dims[1],e[1].dims[2]];t.format==="NHWC"&&(a=[e[0].dims[0],e[1].dims[1],e[1].dims[2],e[0].dims[3]],[Je,at,At,Ct]=[0,3,1,2]);let s=F("output",e[0].dataType,a.length),u=n.type.value,l=M.size(a),c=[{type:12,data:l},...X(e[0].dims,r,a)],f=p=>`
  ${p.registerUniform("output_size","u32").declareVariables(n,i,s)}
  ${rd}
  ${id(u)}
  ${ad(t)}
  ${sd(t)}
  ${od(n,u,t)}

  ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let H_in = i32(uniforms.x_shape[${At}]);
      let W_in = i32(uniforms.x_shape[${Ct}]);

      ${t.alignCorners===0?`
      let x_min = -0.5;
      let x_max = f32(W_in) - 0.5;
      let y_min = -0.5;
      let y_max = f32(H_in) - 0.5;
      `:`
      let x_min = 0.0;
      let x_max = f32(W_in) - 1.0;
      let y_min = 0.0;
      let y_max = f32(H_in) - 1.0;
      `};
      let border = vec4<f32>(x_min, y_min, x_max, y_max);

      let indices = ${s.offsetToIndices("global_idx")};
      var grid_indices = vec3<u32>(indices[${Je}], indices[${At}], indices[${Ct}]);
      let nxy = ${i.getByIndices("grid_indices")};
      var x = gs_denormalize(f32(nxy[0]), W_in);
      var y = gs_denormalize(f32(nxy[1]), H_in);

      ${ud(s,u,t)}
  }`;return{name:"GridSample",shaderCache:{hint:`${t.cacheKey}`,inputDependencies:["type","type"]},getRunData:p=>{let g=M.size(a);return{outputs:[{dims:a,dataType:p[0].dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:c}},getShaderSource:f}},lh=(e,t)=>{nd(e.inputs),e.compute(ld(e.inputs,t))},dh=e=>fe({alignCorners:e.align_corners,mode:e.mode,paddingMode:e.padding_mode,format:e.format})}),Me,dd,ch,vi,cd,_n,ph,fh=U(()=>{"use strict";J(),ne(),Se(),ma(),_a(),re(),wt(),Me=(e,t)=>e.length>t&&e[t].dims.length>0?e[t]:void 0,dd=(e,t)=>{let n=e[0],r=Me(e,1),i=Me(e,2),a=Me(e,3),s=Me(e,4),u=Me(e,5),l=Me(e,6),c=Me(e,7);if(n.dims.length!==3&&n.dims.length!==5)throw new Error("Input query is expected to have 3 or 5 dimensions");let f=n.dims[0],p=n.dims[1],g=n.dims.length===3?n.dims[2]:t.numHeads*n.dims[4],_=p,y=0,w=0,k=Math.floor(g/t.numHeads);if(l&&c&&M.size(l.dims)&&M.size(c.dims)){if(l.dims.length!==4)throw new Error('Input "past_key" is expected to have 4 dimensions');if(l.dims[0]!==f||l.dims[1]!==t.numHeads||l.dims[3]!==k)throw new Error('Input "past_key" shape (batch_size, num_heads, past_sequence_length, head_size)');if(c.dims[0]!==f||c.dims[1]!==t.numHeads||c.dims[3]!==k)throw new Error('Input "past_value" shape (batch_size, num_heads, past_sequence_length, head_size)');if(l.dims[2]!==c.dims[2])throw new Error('Input "past_key" and "past_value" shall have same dim 2 (past_sequence_length)');if(c.dims.length!==4)throw new Error('Input "past_value" is expected to have 4 dimensions');y=l.dims[2],w=l.dims[2]}else if(l&&M.size(l.dims)||c&&M.size(c.dims))throw new Error('Input "past_key" and "past_value" shall be both present or both absent');let x;if(r&&M.size(r.dims)>0){if(n.dims.length!==3)throw new Error('Input "query" is expected to have 3 dimensions when key is given');if(r.dims.length<3||r.dims.length>5)throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');if(n.dims[0]!==r.dims[0])throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');if(r.dims.length===3){if(r.dims[2]!==n.dims[2])throw new Error('Input "query" and "key" shall have same dim 2 (hidden_size)');x=2,_=r.dims[1]}else if(r.dims.length===5){if(r.dims[2]!==t.numHeads||r.dims[3]!==2||r.dims[4]!==k)throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');if(i)throw new Error('Expect "value" be none when "key" has packed kv format.');x=5,_=r.dims[1]}else{if(r.dims[1]!==t.numHeads||r.dims[3]!==k)throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');x=0,_=r.dims[2]}}else{if(n.dims.length!==5)throw new Error('Input "query" is expected to have 5 dimensions when key is empty');if(n.dims[2]!==t.numHeads||n.dims[3]!==3)throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');x=3}if(a&&M.size(a.dims)>0){if(a.dims.length!==1)throw new Error('Input "bias" is expected to have 1 dimension');if(r&&r.dims.length===5&&r.dims[3]===2)throw new Error("bias is not allowed for packed kv.")}let b=y+_,T=0;if(s&&M.size(s.dims)>0){T=8;let z=s.dims;throw z.length===1?z[0]===f?T=1:z[0]===3*f+2&&(T=3):z.length===2&&z[0]===f&&z[1]===b&&(T=5),T===8?new Error('Input "key_padding_mask" shape shall be (batch_size) or (batch_size, total_sequence_length)'):new Error("Mask not supported")}let S=!1,E=g;if(i&&M.size(i.dims)>0){if(i.dims.length!==3&&i.dims.length!==4)throw new Error('Input "value" is expected to have 3 or 4 dimensions');if(n.dims[0]!==i.dims[0])throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');if(i.dims.length===3){if(_!==i.dims[1])throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');E=i.dims[2]}else{if(_!==i.dims[2])throw new Error('Input "key" and "value" shall have the same dim 2 (kv_sequence_length)');E=i.dims[1]*i.dims[3],S=!0}}let A=!1;if(s&&M.size(s.dims)>0)throw new Error("Key padding mask is not supported");if(u&&M.size(u.dims)>0){if(u.dims.length!==4)throw new Error('Input "attention_bias" is expected to have 4 dimensions');if(u.dims[0]!==f||u.dims[1]!==t.numHeads||u.dims[2]!==p||u.dims[3]!==b)throw new Error('Expect "attention_bias" shape (batch_size, num_heads, sequence_length, total_sequence_length)')}return{batchSize:f,sequenceLength:p,pastSequenceLength:y,kvSequenceLength:_,totalSequenceLength:b,maxSequenceLength:w,inputHiddenSize:0,hiddenSize:g,vHiddenSize:E,headSize:k,vHeadSize:Math.floor(E/t.numHeads),numHeads:t.numHeads,isUnidirectional:!1,pastPresentShareBuffer:!1,maskFilterValue:t.maskFilterValue,maskType:T,scale:t.scale,broadcastResPosBias:A,passPastInKv:S,qkvFormat:x}},ch=e=>fe({...e}),vi=fe({perm:[0,2,1,3]}),cd=(e,t,n,r,i,a,s)=>{let u=[r,i,a],l=M.size(u),c=[{type:12,data:l},{type:12,data:s},{type:12,data:a}],f=p=>{let g=F("qkv_with_bias",t.dataType,u),_=R("qkv",t.dataType,u),y=R("bias",n.dataType,u),w=[{name:"output_size",type:"u32"},{name:"bias_offset",type:"u32"},{name:"hidden_size",type:"u32"}];return`
  ${p.registerUniforms(w).declareVariables(_,y,g)}
  ${p.mainStart()}
    ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let bias_offset_idx = (global_idx % uniforms.hidden_size) + uniforms.bias_offset;

    qkv_with_bias[global_idx] = qkv[global_idx] + bias[bias_offset_idx];
  }`};return e.compute({name:"MultiHeadAttentionAddBias",shaderCache:{inputDependencies:["type","type"]},getRunData:()=>({outputs:[{dims:u,dataType:t.dataType,gpuDataType:0}],dispatchGroup:{x:Math.ceil(l/64)},programUniforms:c}),getShaderSource:f},{inputs:[t,n],outputs:[-1]})[0]},_n=(e,t,n,r,i,a,s,u)=>{let l=a;if(s&&M.size(s.dims)>0){if(r===1)throw new Error("AddBiasReshape is not implemented. Please export your model with packed QKV or KV");return l=cd(e,a,s,t,r,n*i,u),l=l.reshape([t,r,n,i]),n===1||r===1?l:e.compute(De(l,vi.perm),{inputs:[l],outputs:[-1]})[0]}else return a.dims.length===3&&(l=a.reshape([t,r,n,i])),n===1||r===1?l:e.compute(De(l,vi.perm),{inputs:[l],outputs:[-1]})[0]},ph=(e,t)=>{let n=dd(e.inputs,t),r=e.inputs[0],i=Me(e.inputs,1),a=Me(e.inputs,2),s=Me(e.inputs,3),u=Me(e.inputs,4),l=Me(e.inputs,5),c=Me(e.inputs,6),f=Me(e.inputs,7);if(r.dims.length===5)throw new Error("Packed QKV is not implemented");if(i?.dims.length===5)throw new Error("Packed KV is not implemented");let p=i&&a&&i.dims.length===4&&a.dims.length===4,g=_n(e,n.batchSize,n.numHeads,n.sequenceLength,n.headSize,r,s,0);if(p)return $n(e,g,i,a,u,void 0,c,f,l,n);if(!i||!a)throw new Error("key and value must be provided");let _=_n(e,n.batchSize,n.numHeads,n.kvSequenceLength,n.headSize,i,s,n.hiddenSize),y=_n(e,n.batchSize,n.numHeads,n.kvSequenceLength,n.vHeadSize,a,s,2*n.hiddenSize);$n(e,g,_,y,u,void 0,c,f,l,n)}}),pd,fd,hd,md,ea,hh,mh,gh=U(()=>{"use strict";J(),ne(),Se(),re(),pd=e=>{if(!e||e.length<1)throw new Error("too few inputs")},fd=(e,t)=>{let n=[],r=t.numOutputs;return e[1].dims[0]>0&&(e[1].getBigInt64Array().forEach(i=>n.push(Number(i))),r=n.length),fe({numOutputs:r,axis:t.axis,splitSizes:n})},hd=e=>`
fn calculateOutputIndex(index: u32) -> u32 {
    for (var i: u32 = 0u; i < ${e}u; i += 1u ) {
    if (index < ${j("uniforms.size_in_split_axis","i",e)}) {
        return i;
    }
    }
    return ${e}u;
}`,md=e=>{let t=e.length,n=[];for(let r=0;r<t;++r){let i=e[r].setByIndices("indices","input[global_idx]");t===1?n.push(i):r===0?n.push(`if (output_number == ${r}u) { ${i} }`):r===t-1?n.push(`else { ${i} }`):n.push(`else if (output_number == ${r}) { ${i} }`)}return`
      fn writeBufferData(output_number: u32, indices: ${e[0].type.indices}, global_idx: u32) {
        ${n.join(`
`)}
      }`},ea=(e,t)=>{let n=e[0].dims,r=M.size(n),i=e[0].dataType,a=M.normalizeAxis(t.axis,n.length),s=new Array(t.numOutputs),u=R("input",i,n.length),l=new Array(t.numOutputs),c=[],f=[],p=0,g=[{type:12,data:r}];for(let y=0;y<t.numOutputs;y++){p+=t.splitSizes[y],l[y]=p;let w=n.slice();w[a]=t.splitSizes[y],f.push(w),s[y]=F(`output${y}`,i,w.length),c.push({dims:f[y],dataType:e[0].dataType})}g.push({type:12,data:l},...X(n,...f));let _=y=>`
  ${y.registerUniform("input_size","u32").registerUniform("size_in_split_axis","u32",l.length).declareVariables(u,...s)}
  ${hd(l.length)}
  ${md(s)}

  ${y.mainStart()}
    ${y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.input_size")}

    var indices = ${u.offsetToIndices("global_idx")};
    var index = ${u.indicesGet("indices",a)};
    let output_number = calculateOutputIndex(index);
    if (output_number != 0) {
      index -= ${j("uniforms.size_in_split_axis","output_number - 1u",l.length)};
      ${u.indicesSet("indices",a,"index")};
    }
    writeBufferData(output_number, indices, global_idx);
  }`;return{name:"Split",shaderCache:{hint:t.cacheKey,inputDependencies:["rank"]},getShaderSource:_,getRunData:()=>({outputs:c,dispatchGroup:{x:Math.ceil(r/64)},programUniforms:g})}},hh=(e,t)=>{pd(e.inputs);let n=e.inputs.length===1?t:fd(e.inputs,t);e.compute(ea(e.inputs,n),{inputs:[0]})},mh=e=>{let t=e.axis,n=e.splitSizes,r=e.numOutputs<0?n.length:e.numOutputs;if(r!==n.length)throw new Error("numOutputs and splitSizes length must be equal");return fe({axis:t,numOutputs:r,splitSizes:n})}}),gd,ar,yh,_h=U(()=>{"use strict";J(),ne(),Se(),re(),gd=(e,t)=>{let[n,r,i,a]=e,{numHeads:s,rotaryEmbeddingDim:u}=t;if(n.dims.length!==3&&n.dims.length!==4)throw new Error(`Input 'x' is expected to have 3 or 4 dimensions, got ${n.dims.length}`);if(!M.areEqual(r.dims,[])&&!M.areEqual(r.dims,[1])&&r.dims.length!==2)throw new Error(`Input 'position_ids' is expected to have 0, 1, or 2 dimensions, got ${r.dims.length}`);if(i.dims.length!==2)throw new Error(`Input 'cos_cache' is expected to have 2 dimensions, got ${i.dims.length}`);if(a.dims.length!==2)throw new Error(`Input 'sin_cache' is expected to have 2 dimensions, got ${a.dims.length}`);if(!M.areEqual(i.dims,a.dims))throw new Error("Inputs 'cos_cache' and 'sin_cache' are expected to have the same shape");if(u>0&&s===0)throw new Error("num_heads must be provided if rotary_embedding_dim is specified");let l=n.dims[0],c=n.dims[n.dims.length-2],f=i.dims[0],p=M.sizeFromDimension(n.dims,1)/c,g=u===0?i.dims[1]*2:p/s;if(u>g)throw new Error("rotary_embedding_dim must be less than or equal to head_size");if(r.dims.length===2){if(l!==r.dims[0])throw new Error(`Input 'position_ids' dimension 0 should be of size batch_size, got ${r.dims[0]}`);if(c!==r.dims[1])throw new Error(`Input 'position_ids' dimension 1 should be of size sequence_length, got ${r.dims[1]}`)}if(c>f)throw new Error("Updating cos_cache and sin_cache in RotaryEmbedding is not currently supported");if(g/2!==i.dims[1]&&u/2!==i.dims[1])throw new Error(`Input 'cos_cache' dimension 1 should be same as head_size / 2 or rotary_embedding_dim / 2, got ${i.dims[1]}`)},ar=(e,t)=>{let{interleaved:n,numHeads:r,rotaryEmbeddingDim:i,scale:a}=t,s=e[0].dims[0],u=M.sizeFromDimension(e[0].dims,1),l=e[0].dims[e[0].dims.length-2],c=u/l,f=e[2].dims[1],p=i===0?f*2:c/r,g=new Array(s,l,c/p,p-f),_=M.computeStrides(g),y=[{type:1,data:a},{type:12,data:g},{type:12,data:_},...e[0].dims.length===3?new Array({type:12,data:[u,c,p,1]}):[],...e[0].dims.length===4?new Array({type:12,data:[u,p,l*p,1]}):[],...X(e[0].dims,e[1].dims,e[2].dims,e[3].dims,e[0].dims)],w=k=>{let x=R("input",e[0].dataType,e[0].dims.length),b=R("position_ids",e[1].dataType,e[1].dims.length),T=R("cos_cache",e[2].dataType,e[2].dims.length),S=R("sin_cache",e[3].dataType,e[3].dims.length),E=F("output",e[0].dataType,e[0].dims.length);return k.registerUniforms([{name:"scale",type:"f32"},{name:"global_shape",type:"u32",length:g.length},{name:"global_strides",type:"u32",length:_.length},{name:"input_output_strides",type:"u32",length:_.length}]),`
        ${k.declareVariables(x,b,T,S,E)}

        ${k.mainStart(Yt)}
          let half_rotary_emb_dim = uniforms.${T.name}_shape[1];
          let bsnh = global_idx / uniforms.global_strides % uniforms.global_shape;
          let size = uniforms.global_shape[0] * uniforms.global_strides[0];
          ${k.guardAgainstOutOfBoundsWorkgroupSizes("size")}

          if (bsnh[3] < half_rotary_emb_dim) {
            let position_ids_idx =
                ${b.broadcastedIndicesToOffset("bsnh.xy",F("",b.type.tensor,2))};
            let position_id =
                u32(${b.getByOffset("position_ids_idx")}) + select(0, bsnh[1], position_ids_idx == 0);
            let i = dot(bsnh, uniforms.input_output_strides) + select(0, bsnh[3], ${n});
            let j = i + select(half_rotary_emb_dim, 1, ${n});
            let re = ${x.getByOffset("i")} * ${T.get("position_id","bsnh[3]")} -
                ${x.getByOffset("j")} * ${S.get("position_id","bsnh[3]")};
            ${E.setByOffset("i","re")}
            let im = ${x.getByOffset("i")} * ${S.get("position_id","bsnh[3]")} +
                ${x.getByOffset("j")} * ${T.get("position_id","bsnh[3]")};
            ${E.setByOffset("j","im")}
          } else {
            let k = dot(bsnh, uniforms.input_output_strides) + half_rotary_emb_dim;
            ${E.setByOffset("k",x.getByOffset("k"))}
          }
        }`};return{name:"RotaryEmbedding",shaderCache:{hint:fe({interleaved:n}).cacheKey,inputDependencies:["rank","rank","rank","rank"]},getShaderSource:w,getRunData:()=>({outputs:[{dims:e[0].dims,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(M.size(g)/Yt)},programUniforms:y})}},yh=(e,t)=>{gd(e.inputs,t),e.compute(ar(e.inputs,t))}}),yd,_d,ki,bd,bh,t_=U(()=>{"use strict";Se(),J(),_a(),fh(),gh(),wt(),_h(),re(),yd=(e,t)=>{if(t.doRotary&&e.length<=7)throw new Error("cos_cache and sin_cache inputs are required if do_rotary is specified");let n=e[0],r=e[1],i=e[2],a=e[3],s=e[4];if(t.doRotary!==0&&e.length<=7)throw new Error("cos_cast and sin_cache are expected if do_rotary attribute is non-zero");if(t.localWindowSize!==-1)throw new Error("Local attention is not supported");if(t.softcap!==0)throw new Error("Softcap is not supported");if(t.rotaryInterleaved!==0)throw new Error("Rotary interleaved is not supported");if(t.smoothSoftmax)throw new Error("Smooth softmax is not supported");if(n.dims.length!==3&&n.dims.length!==5)throw new Error("Input query is expected to have 3 or 5 dimensions");let u=!1,l=n.dims[0],c=n.dims[1],f=n.dims.length===3?u?n.dims[2]/3:n.dims[2]:t.numHeads*n.dims[4],p=c,g=0,_=!r||r.dims.length===0,y=Math.floor(_?f/(t.numHeads+2*t.kvNumHeads):f/t.numHeads);_&&(f=y*t.numHeads);let w=a&&a.dims.length!==0,k=s&&s.dims.length!==0;if(w&&a.dims.length===4&&a.dims[0]===l&&a.dims[1]!==t.kvNumHeads&&a.dims[2]===t.kvNumHeads&&a.dims[3]===y)throw new Error("BSNH pastKey/pastValue is not supported");if(w&&k){if(a.dims.length!==4)throw new Error('Input "past_key" is expected to have 4 dimensions');if(s.dims.length!==4)throw new Error('Input "past_value" is expected to have 4 dimensions');g=a.dims[2]}else if(w||k)throw new Error('Input "past_key" and "past_value" shall be both present or both absent');let x=1;if(r&&r.dims.length>0){if(n.dims.length!==3)throw new Error('Input "query" is expected to have 3 dimensions when key is given');if(r.dims.length<3||r.dims.length>5)throw new Error('Input "key" is expected to have 3, 4, or 5 dimensions');if(n.dims[0]!==r.dims[0])throw new Error('Input "query" and "key" shall have same dim 0 (batch size)');if(r.dims.length===3){if(n.dims[2]%r.dims[2]!==0)throw new Error('Dimension 2 of "query" should be a multiple of "key"');p=r.dims[1]}else if(r.dims.length===5){if(r.dims[2]!==t.numHeads||r.dims[3]!==2||r.dims[4]!==y)throw new Error('Expect "key" shape (batch_size, kv_sequence_length, num_heads, 2, head_size) for packed kv');if(i)throw new Error('Expect "value" be none when "key" has packed kv format.');p=r.dims[1]}else{if(r.dims[1]!==t.numHeads||r.dims[3]!==y)throw new Error('Expect "key" shape (batch_size, num_heads, kv_sequence_length, head_size) for past_key');p=r.dims[2]}}else{if(n.dims.length!==3&&n.dims.length!==5)throw new Error('Input "query" is expected to have 3 or 5 dimensions when key is empty');if(n.dims.length===5&&(n.dims[2]!==t.numHeads||n.dims[3]!==3))throw new Error('Expect "query" shape (batch_size, kv_sequence_length, num_heads, 3, head_size) for packed kv');x=3}let b=0,T=!1,S=t.kvNumHeads?y*t.kvNumHeads:f;if(i&&i.dims.length>0){if(i.dims.length!==3&&i.dims.length!==4)throw new Error('Input "value" is expected to have 3 or 4 dimensions');if(n.dims[0]!==i.dims[0])throw new Error('Input "query" and "value" shall have same dim 0 (batch_size)');if(i.dims.length===3){if(p!==i.dims[1])throw new Error('Input "key" and "value" shall have the same dim 1 (kv_sequence_length)');S=i.dims[2]}else{if(p!==i.dims[2])throw new Error('Input "past_key" and "past_value" shall have the same dim 2 (kv_sequence_length)');S=i.dims[1]*i.dims[3],T=!0}}let E=e.length>4?e[5]:void 0;if(E){if(E.dims.length===0)throw new Error("seqlens_k must be at least 1D, got scalar.");let A=E.dims.reduce((z,v)=>z*v,1);if(A!==l)throw new Error(`seqlens_k must have batch_size (${l}) elements, got ${A}.`);for(let z=0;z<E.dims.length;z++)if(E.dims[z]!==1&&E.dims[z]!==l)throw new Error(`seqlens_k has unexpected shape. Each dimension must be 1 or batch_size (${l}), got dims[${z}] = ${E.dims[z]}.`)}return{batchSize:l,sequenceLength:c,pastSequenceLength:g,kvSequenceLength:p,totalSequenceLength:-1,maxSequenceLength:-1,inputHiddenSize:0,hiddenSize:f,vHiddenSize:S,headSize:y,vHeadSize:Math.floor(S/t.kvNumHeads),numHeads:t.numHeads,kvNumHeads:t.kvNumHeads,nReps:t.numHeads/t.kvNumHeads,pastPresentShareBuffer:!1,maskType:b,scale:t.scale,broadcastResPosBias:!1,passPastInKv:T,qkvFormat:x}},_d=fe({perm:[0,2,1,3]}),ki=(e,t,n)=>{let r=t,i=n.kvNumHeads;return t.dims.length===3&&n.kvSequenceLength!==0&&(r=t.reshape([n.batchSize,n.kvSequenceLength,i,n.headSize]),r=e.compute(De(r,_d.perm),{inputs:[r],outputs:[-1]})[0]),r},bd=(e,t,n,r)=>{let i=7,a=["type","type"],s=[e*t],u=e*t,l=[{type:12,data:u},{type:12,data:t},{type:12,data:e}],c=f=>{let p=R("seq_lens",n.dataType,n.dims),g=R("total_seq_lens",r.dataType,r.dims),_=F("pos_ids",i,s),y=[{name:"output_size",type:"u32"},{name:"sequence_length",type:"u32"},{name:"batch_size",type:"u32"}];return`
  ${f.registerUniforms(y).declareVariables(p,g,_)}
  ${f.mainStart()}
    ${f.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
    let total_sequence_length = u32(${g.getByOffset("0")});
    let is_subsequent_prompt = uniforms.sequence_length > 1 && uniforms.sequence_length != total_sequence_length;
    let is_first_prompt = !is_subsequent_prompt && uniforms.sequence_length == total_sequence_length;
    let batch_idx = global_idx / uniforms.sequence_length;
    let sequence_idx = i32(global_idx % uniforms.sequence_length);
    var pos_id: i32 = 0;
    let seqlen = ${p.getByOffset("batch_idx")};
    let total_seqlen = seqlen + 1;
    if (is_first_prompt) {
      if (sequence_idx < total_seqlen) {
        pos_id = sequence_idx;
      } else {
        pos_id = 1;
      }
      ${_.setByOffset("global_idx","pos_id")}
    } else if (is_subsequent_prompt) {
      let past_seqlen = total_seqlen - i32(uniforms.sequence_length);
      if (past_seqlen + sequence_idx < total_seqlen) {
        pos_id = past_seqlen + sequence_idx;
      } else {
        pos_id = 1;
      }
      ${_.setByOffset("global_idx","pos_id")}
    } else if (global_idx < uniforms.batch_size) {
      ${_.setByOffset("global_idx","seqlen")}
    };
  }
  `};return{name:"GeneratePositionIds",shaderCache:{hint:`${e};${t}`,inputDependencies:a},getRunData:()=>({outputs:[{dims:s,dataType:i}],dispatchGroup:{x:Math.ceil(u/64)},programUniforms:l}),getShaderSource:c}},bh=(e,t)=>{if(e.inputs.length>14&&e.inputs[14]||e.inputs.length>15&&e.inputs[15])throw new Error("GroupQueryAttention (JSEP): q_norm_weight / k_norm_weight inputs are not supported. The per-head Q/K RMS normalization prologue is implemented only on the CUDA and native WebGPU EPs.");let n=yd(e.inputs,t);if(e.inputs[0].dims.length===5)throw new Error("Packed QKV is not implemented");if(e.inputs[1]?.dims.length===5)throw new Error("Packed KV is not implemented");let r=e.inputs[0],i=e.inputs[1]&&e.inputs[1].dims.length>0?e.inputs[1]:void 0,a=e.inputs[2]&&e.inputs[2].dims.length>0?e.inputs[2]:void 0,s=e.inputs[3]&&e.inputs[3].dims.length!==0?e.inputs[3]:void 0,u=e.inputs[4]&&e.inputs[4].dims.length!==0?e.inputs[4]:void 0,l=e.inputs.length>4?e.inputs[5]:void 0,c=e.inputs.length>5?e.inputs[6]:void 0,f=n.kvNumHeads?n.kvNumHeads:n.numHeads,p=fe({axis:2,numOutputs:3,splitSizes:[n.numHeads*n.headSize,f*n.headSize,f*n.headSize]}),[g,_,y]=!i&&!a?e.compute(ea([r],p),{inputs:[r],outputs:[-1,-1,-1]}):[r,i,a],w,k;if(t.doRotary){let S=e.compute(bd(n.batchSize,n.sequenceLength,l,c),{inputs:[l,c],outputs:[-1]})[0],E=e.inputs[7],A=e.inputs[8],z=fe({interleaved:t.rotaryInterleaved!==0,numHeads:n.numHeads,rotaryEmbeddingDim:0,scale:t.scale}),v=[g,S,E,A],D=[-1];w=e.compute(ar(v,z),{inputs:v,outputs:D})[0],v.splice(0,1,_);let q=fe({interleaved:t.rotaryInterleaved!==0,numHeads:n.kvNumHeads,rotaryEmbeddingDim:0,scale:t.scale});k=e.compute(ar(v,q),{inputs:v,outputs:D})[0]}let x=_n(e,n.batchSize,n.numHeads,n.sequenceLength,n.headSize,t.doRotary?w:g,void 0,0),b=ki(e,t.doRotary?k:_,n),T=ki(e,y,n);$n(e,x,b,T,void 0,void 0,s,u,void 0,n,l,c)}}),Si,wd,$d,wh,n_=U(()=>{"use strict";J(),ne(),wt(),re(),Si=(e,t,n,r,i,a,s,u)=>{let l=ke(a),c=l===1?"f32":`vec${l}f`,f=l===1?"vec2f":`mat2x${l}f`,p=i*s,g=64;p===1&&(g=256);let _=[i,s,a/l],y=[i,s,2],w=["rank","type","type"],k=[];k.push(...X(_,y));let x=b=>{let T=R("x",t.dataType,3,l),S=R("scale",n.dataType,n.dims),E=R("bias",r.dataType,r.dims),A=F("output",1,3,2),z=[T,S,E,A];return`
  var<workgroup> workgroup_shared : array<${f}, ${g}>;
  const workgroup_size = ${g}u;
  ${b.declareVariables(...z)}
  ${b.mainStart(g)}
    let batch = workgroup_index / uniforms.x_shape[1];
    let channel = workgroup_index % uniforms.x_shape[1];
    let hight = uniforms.x_shape[2];
    // initialize workgroup memory
    var sum = ${c}(0);
    var squared_sum = ${c}(0);
    for (var h = local_idx; h < hight; h += workgroup_size) {
      let value = ${c}(${T.get("batch","channel","h")});
      sum += value;
      squared_sum += value * value;
    }
    workgroup_shared[local_idx] = ${f}(sum, squared_sum);
    workgroupBarrier();

    for (var currSize = workgroup_size >> 1;  currSize > 0; currSize = currSize >> 1) {
      if (local_idx < currSize) {
        workgroup_shared[local_idx] = workgroup_shared[local_idx] + workgroup_shared[local_idx + currSize];
      }
      workgroupBarrier();
    }
    if (local_idx == 0) {
      let sum_final = ${bt("workgroup_shared[0][0]",l)} / f32(hight * ${l});
      let squared_sum_final = ${bt("workgroup_shared[0][1]",l)} / f32(hight * ${l});

      let inv_std_dev = inverseSqrt(squared_sum_final - sum_final * sum_final + f32(${u}));
      let channel_scale = inv_std_dev * f32(scale[channel]);
      let channel_shift = f32(bias[channel]) - sum_final * channel_scale;
      output[workgroup_index] = vec2f(channel_scale, channel_shift);
    }
  }`};return e.compute({name:"InstanceNormComputeChannelScaleShift",shaderCache:{hint:`${l};${u};${g}`,inputDependencies:w},getRunData:()=>({outputs:[{dims:y,dataType:1}],dispatchGroup:{x:p},programUniforms:k}),getShaderSource:x},{inputs:[t,n,r],outputs:[-1]})[0]},wd=(e,t,n)=>{let r=t[0].dims,i=r,a=2,s=r[0],u=r[1],l=M.sizeFromDimension(r,a),c=ke(l),f=M.size(i)/c,p=Si(e,t[0],t[1],t[2],s,l,u,n.epsilon),g=[s,u,l/c],_=[s,u],y=["type","none"],w=k=>{let x=R("x",t[0].dataType,g.length,c),b=R("scale_shift",1,_.length,2),T=F("output",t[0].dataType,g.length,c),S=[x,b,T];return`
  ${k.registerUniform("output_size","u32").declareVariables(...S)}
  ${k.mainStart()}
  ${k.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let outputIndices = ${T.offsetToIndices("global_idx")};
      let batch = outputIndices[0];
      let channel = outputIndices[1];
      let scale_shift = ${b.getByIndices("vec2<u32>(batch, channel)")};
      let value = ${x.getByOffset("global_idx")} * ${T.type.value}(scale_shift.x) + ${T.type.value}(scale_shift.y);
      ${T.setByOffset("global_idx","value")};
  }`};e.compute({name:"InstanceNormalization",shaderCache:{hint:`${c}`,inputDependencies:y},getRunData:()=>({outputs:[{dims:i,dataType:t[0].dataType}],dispatchGroup:{x:Math.ceil(f/64)},programUniforms:[{type:12,data:f},...X(g,_,g)]}),getShaderSource:w},{inputs:[t[0],p]})},$d=(e,t,n)=>{let r=t[0].dims,i=r,a=r[0],s=r[r.length-1],u=M.sizeFromDimension(r,1)/s,l=ke(s),c=M.size(i)/l,f=[{type:12,data:u},{type:12,data:Math.floor(s/l)}],p=["type","type"],g=!1,_=[0,r.length-1];for(let x=0;x<r.length-2;x++)g=g||r[x+1]!==1,_.push(x+1);g=g&&r[r.length-1]!==1;let y=g?e.compute(De(e.inputs[0],_),{inputs:[e.inputs[0]],outputs:[-1]})[0]:e.inputs[0].reshape(Array.from({length:r.length},(x,b)=>r[_[b]])),w=Si(e,y,t[1],t[2],a,u,s,n.epsilon),k=x=>{let b=Ee(t[0].dataType),T=l===1?"vec2f":`mat${l}x2f`,S=z=>{let v=z===0?"x":"y",D=l===1?"f32":`vec${l}f`;switch(l){case 1:return`${b}(${D}(scale.${v}))`;case 2:return`vec2<${b}>(${D}(scale[0].${v}, scale[1].${v}))`;case 4:return`vec4<${b}>(${D}(scale[0].${v}, scale[1].${v}, scale[2].${v}, scale[3].${v}))`;default:throw new Error(`Not supported compoents ${l}`)}},E=R("input",t[0].dataType,t[0].dims,l),A=F("output",t[0].dataType,i,l);return`
  @group(0) @binding(0) var<storage, read> input : array<${E.type.storage}>;
  @group(0) @binding(1) var<storage, read> scale_input : array<${T}>;
  @group(0) @binding(2) var<storage, read_write> output : array<${A.type.storage}>;
  struct Uniforms {H: u32, C : u32};
  @group(0) @binding(3) var<uniform> uniforms: Uniforms;

  ${x.mainStart()}
    let current_image_number = global_idx / (uniforms.C * uniforms.H);
    let current_channel_number = global_idx % uniforms.C;

    let scale_offset = current_image_number * uniforms.C + current_channel_number;
    let scale = scale_input[scale_offset];
    output[global_idx] = fma(input[global_idx], ${S(0)}, ${S(1)});
  }`};e.compute({name:"InstanceNormalizationNHWC",shaderCache:{hint:`${l}`,inputDependencies:p},getRunData:()=>({outputs:[{dims:i,dataType:t[0].dataType}],dispatchGroup:{x:Math.ceil(c/64)},programUniforms:f}),getShaderSource:k},{inputs:[t[0],w]})},wh=(e,t)=>{t.format==="NHWC"?$d(e,e.inputs,t):wd(e,e.inputs,t)}}),xd,vd,$h,r_=U(()=>{"use strict";J(),ne(),re(),xd=e=>{if(!e||e.length<2)throw new Error("layerNorm requires at least 2 inputs.")},vd=(e,t,n)=>{let r=t.simplified,i=e[0].dims,a=e[1],s=!r&&e[2],u=i,l=M.normalizeAxis(t.axis,i.length),c=M.sizeToDimension(i,l),f=M.sizeFromDimension(i,l),p=M.size(a.dims),g=s?M.size(s.dims):0;if(p!==f||s&&g!==f)throw new Error(`Size of X.shape()[axis:] == ${f}.
       Size of scale and bias (if provided) must match this.
       Got scale size of ${p} and bias size of ${g}`);let _=[];for(let E=0;E<i.length;++E)E<l?_.push(i[E]):_.push(1);let y=ke(f),w=["type","type"],k=[{type:12,data:c},{type:1,data:f},{type:12,data:Math.floor(f/y)},{type:1,data:t.epsilon}];s&&w.push("type");let x=n>1,b=n>2,T=E=>{let A=Ee(e[0].dataType),z=[R("x",e[0].dataType,e[0].dims,y),R("scale",a.dataType,a.dims,y)];s&&z.push(R("bias",s.dataType,s.dims,y)),z.push(F("output",e[0].dataType,u,y)),x&&z.push(F("mean_data_output",1,_)),b&&z.push(F("inv_std_output",1,_));let v=[{name:"norm_count",type:"u32"},{name:"norm_size",type:"f32"},{name:"norm_size_vectorized",type:"u32"},{name:"epsilon",type:"f32"}];return`
  ${E.registerUniforms(v).declareVariables(...z)}
  ${E.mainStart()}
    ${E.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.norm_count")}
    let offset = global_idx * uniforms.norm_size_vectorized;
    var mean_vector = ${Vi("f32",y)};
    var mean_square_vector = ${Vi("f32",y)};

    for (var h: u32 = 0u; h < uniforms.norm_size_vectorized; h++) {
      let value = ${Kt(A,y,"x[h + offset]")};
      mean_vector += value;
      mean_square_vector += value * value;
    }
    let mean = ${bt("mean_vector",y)} / uniforms.norm_size;
    let inv_std_dev = inverseSqrt(${bt("mean_square_vector",y)} / uniforms.norm_size ${r?"":"- mean * mean"} + uniforms.epsilon);

    for (var j: u32 = 0; j < uniforms.norm_size_vectorized; j++) {
      let f32input = ${Kt(A,y,"x[j + offset]")};
      let f32scale = ${Kt(A,y,"scale[j]")};
      output[j + offset] = ${z[0].type.value}((f32input ${r?"":"- mean"}) * inv_std_dev * f32scale
        ${s?`+ ${Kt(A,y,"bias[j]")}`:""}
      );
    }

    ${x?"mean_data_output[global_idx] = mean":""};
    ${b?"inv_std_output[global_idx] = inv_std_dev":""};
  }`},S=[{dims:u,dataType:e[0].dataType}];return x&&S.push({dims:_,dataType:1}),b&&S.push({dims:_,dataType:1}),{name:"LayerNormalization",shaderCache:{hint:`${y};${n};${r}`,inputDependencies:w},getRunData:()=>({outputs:S,dispatchGroup:{x:Math.ceil(c/64)},programUniforms:k}),getShaderSource:T}},$h=(e,t)=>{xd(e.inputs),e.compute(vd(e.inputs,t,e.outputCount))}}),kd,xh,i_=U(()=>{"use strict";ne(),va(),ka(),kd=e=>{if(!e||e.length!==2)throw new Error("MatMul requires 2 inputs.");if(e[0].dims[e[0].dims.length-1]!==e[1].dims[e[1].dims.length-2])throw new Error("shared dimension does not match.")},xh=e=>{kd(e.inputs);let t=Xt.calcShape(e.inputs[0].dims,e.inputs[1].dims,!0);if(!t)throw new Error("Can't use matmul on the given tensors");let n=t[t.length-1],r=e.inputs[0].dims[e.inputs[0].dims.length-1];if(n<8&&r<8)e.compute(xa(e.inputs,{activation:""},t));else{let i=t[t.length-2],a=M.size(e.inputs[0].dims.slice(0,-2)),s=M.size(e.inputs[1].dims.slice(0,-2));if(a!==1&&i===1&&s===1){let u=e.inputs[0].reshape([1,a,r]),l=e.inputs[1].reshape([1,r,n]),c=[1,a,n],f=[u,l];e.compute(ir(f,{activation:""},t,c),{inputs:f})}else e.compute(ir(e.inputs,{activation:""},t))}}}),Sd,Td,Id,vh,kh,a_=U(()=>{"use strict";J(),ne(),Se(),re(),Sd=(e,t)=>{if(e.length<3||e.length>4)throw new Error("MatMulNBits requires 3 or 4 inputs");let n=e[0],r=n.dims.length;if(n.dims[r-1]!==t.k)throw new Error("The last dim of input shape does not match the k value");let i=Math.floor((t.k+t.blockSize-1)/t.blockSize),a=t.blockSize/8*t.bits,s=e[1];if(!M.areEqual(s.dims,[t.n,i,a]))throw new Error("The second inputs must be 3D tensor with shape N X nBlocksPerCol X blobSize");let u=e[2].dims;if(M.size(u)!==t.n*i)throw new Error("scales input size error.");if(e.length===4){let l=e[3].dims,c=t.n*(t.bits===8?i:Math.floor((i*t.bits+7)/8));if(M.size(l)!==c)throw new Error("zeroPoints input size error.")}},Td=(e,t)=>{let n=e[0].dims,r=n.length,i=n[r-2],a=t.k,s=t.n,u=n.slice(0,r-2),l=M.size(u),c=e[1].dims[2]/4,f=e[0].dataType,p=ke(t.k),g=ke(c),_=ke(s),y=u.concat([i,s]),w=i>1&&s/_%2===0?2:1,k=M.size(y)/_/w,x=64,b=[],T=[l,i,a/p],S=M.convertShape(e[1].dims).slice();S.splice(-1,1,c/g),b.push(...X(T)),b.push(...X(S)),b.push(...X(e[2].dims)),e.length===4&&b.push(...X(M.convertShape(e[3].dims)));let E=[l,i,s/_];b.push(...X(E));let A=z=>{let v=T.length,D=R("a",e[0].dataType,v,p),q=R("b",12,S.length,g),Y=R("scales",e[2].dataType,e[2].dims.length),W=[D,q,Y],H=e.length===4?R("zero_points",12,e[3].dims.length):void 0;H&&W.push(H);let oe=E.length,O=F("output",e[0].dataType,oe,_),P=Ee(e[0].dataType),ee=(()=>{switch(p){case 1:return`array<${P}, 8>`;case 2:return`mat4x2<${P}>`;case 4:return`mat2x4<${P}>`;default:throw new Error(`${p}-component is not supported.`)}})(),te=Math.floor(32/t.bits),Z=Math.floor(te/8),ie=()=>{let K="";for(let V=0;V<Z;V++){let $e=V*t.bits*4,Oe=$e+t.bits;K+=`
          // reuse a data (pass ${V})
            var input_offset${V>0?V:""} = ${V===0?D.indicesToOffset(`${D.type.indices}(batch, row, word_offset)`):"input_offset"};
            var a_data${V>0?V:""}: ${ee};
            for (var j${V>0?V:""}: u32 = 0; j${V>0?V:""} < ${8/p}; j${V>0?V:""}++) {
              a_data${V>0?V:""}[j${V>0?V:""}] = ${D.getByOffset(`input_offset${V>0?V:""}`)};
              input_offset${V>0?V:""}++;
            }
          `;for(let xe=0;xe<_*w;xe++)K+=`
            b_value = ${g===1?`b${xe}_data`:`b${xe}_data[i]`};
            ${t.bits===2?`{
              let half_word = b_value >> ${V*16}u;
              let byte_lo = half_word & 0xFFu;
              let byte_hi = (half_word >> 8u) & 0xFFu;
              let spread_word = (byte_lo & 0xFu) | ((byte_lo >> 4u) << 8u) | ((byte_hi & 0xFu) << 16u) | ((byte_hi >> 4u) << 24u);
              b_value_lower = unpack4xU8(spread_word & b_mask);
              b_value_upper = unpack4xU8((spread_word >> 2u) & b_mask);
            }`:`b_value_lower = unpack4xU8((b_value >> ${$e}u) & b_mask);
            b_value_upper = unpack4xU8((b_value >> ${Oe}u) & b_mask);`}
            b_quantized_values = ${ee}(${Array.from({length:4},(Ae,me)=>`${P}(b_value_lower[${me}]), ${P}(b_value_upper[${me}])`).join(", ")});
            b_dequantized_values = ${p===1?`${ee}(${Array.from({length:8},(Ae,me)=>`(b_quantized_values[${me}] - ${H?`zero_point${xe}`:"zero_point"}) * scale${xe}`).join(", ")});`:`(b_quantized_values - ${ee}(${Array(8).fill(`${H?`zero_point${xe}`:"zero_point"}`).join(",")})) * scale${xe};`};
            workgroup_shared[local_id.x * ${w} + ${Math.floor(xe/_)}]${_>1?`[${xe%_}]`:""} += ${Array.from({length:8/p},(Ae,me)=>`${p===1?`a_data${V>0?V:""}[${me}] * b_dequantized_values[${me}]`:`dot(a_data${V>0?V:""}[${me}], b_dequantized_values[${me}])`}`).join(" + ")};
          `}return K},N=()=>{let K=`
            var col_index = col * ${_};
            ${H?`
            let zero_point_values_per_byte: u32 = ${Math.floor(8/t.bits)}u;
            let zero_point_bytes_per_col = (nBlocksPerCol + zero_point_values_per_byte - 1u) / zero_point_values_per_byte;
            var zero_point_byte_count: u32;
            var zero_point_word_index: u32;
            var zero_point_byte_offset: u32;
            let zero_point_sub_offset: u32 = block % zero_point_values_per_byte;
            var zero_point_bits_offset: u32;
            var zero_point_word: u32;`:`
            // The default zero point is ${Math.pow(2,t.bits-1)} for unsigned ${t.bits}-bit quantization.
            let zero_point = ${P}(${Math.pow(2,t.bits-1).toFixed(1)});`}
            `;for(let V=0;V<_*w;V++)K+=`
            let scale${V} = ${Y.getByOffset("col_index * nBlocksPerCol + block")};
            ${H?`
            zero_point_byte_count = col_index * zero_point_bytes_per_col + (block / zero_point_values_per_byte);
            zero_point_word_index = zero_point_byte_count >> 0x2u;
            zero_point_byte_offset = zero_point_byte_count & 0x3u;
            zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_sub_offset * ${t.bits}u);
            zero_point_word = ${H.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point${V} = ${P}((zero_point_word) & ${t.bits===2?"0x3u":"0xFu"});`:""}
            col_index += 1;`;return K},Q=()=>{let K=`col_index = col * ${_};`;for(let V=0;V<_*w;V++)K+=`
            let b${V}_data = ${q.getByIndices(`${q.type.indices}(col_index, block, word)`)};
            col_index += 1;`;return K+=`
            var b_value: u32;
            let b_mask: u32 = ${t.bits===2?"0x03030303u":"0x0F0F0F0Fu"};
            var b_value_lower: vec4<u32>;
            var b_value_upper: vec4<u32>;
            var b_quantized_values: ${ee};
            var b_dequantized_values: ${ee};`,K};return`
        var<workgroup> workgroup_shared: array<${O.type.value}, ${w*x}>;
        ${z.declareVariables(...W,O)}
        ${z.mainStart([x,1,1])}
          let output_indices = ${O.offsetToIndices(`(global_idx / ${x}) * ${w}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let nBlocksPerCol = uniforms.b_shape[1];

          for (var block = local_id.x; block < nBlocksPerCol; block += ${x}) {
            //process one block
            var word_offset: u32 = block * ${t.blockSize/p};
            ${N()}
            for (var word: u32 = 0; word < ${c}; word += ${g}) {
              ${Q()}
              for (var i: u32 = 0; i < ${g}; i++) {
                ${ie()}
                word_offset += ${te/p};
              }
            }
          }
          workgroupBarrier();

          if (local_id.x < ${w}) {
            var output_value: ${O.type.value} = ${O.type.value}(0);
            var workgroup_shared_offset: u32 = local_id.x;
            for (var b: u32 = 0u; b < ${x}u; b++) {
              output_value += workgroup_shared[workgroup_shared_offset];
              workgroup_shared_offset += ${w};
            }
            ${O.setByIndices(`${O.type.indices}(batch, row, col + local_id.x)`,"output_value")};
          }
        }`};return{name:"MatMulNBits",shaderCache:{hint:`${t.blockSize};${t.bits};${p};${g};${_};${w};${x}`,inputDependencies:Array(e.length).fill("rank")},getRunData:()=>({outputs:[{dims:y,dataType:f}],dispatchGroup:{x:k},programUniforms:b}),getShaderSource:A}},Id=(e,t)=>{let n=e[0].dims,r=n.length,i=n[r-2],a=t.k,s=t.n,u=n.slice(0,r-2),l=M.size(u),c=e[1].dims[2]/4,f=e[0].dataType,p=ke(t.k),g=ke(c),_=u.concat([i,s]),y=128,w=s%8===0?8:s%4===0?4:1,k=y/w,x=Math.floor(32/t.bits),b=k*g*x,T=b/p,S=b/t.blockSize,E=M.size(_)/w,A=[],z=[l,i,a/p],v=M.convertShape(e[1].dims).slice();v.splice(-1,1,c/g),A.push(...X(z)),A.push(...X(v)),A.push(...X(e[2].dims)),e.length===4&&A.push(...X(M.convertShape(e[3].dims)));let D=[l,i,s];A.push(...X(D));let q=Y=>{let W=z.length,H=R("a",e[0].dataType,W,p),oe=R("b",12,v.length,g),O=R("scales",e[2].dataType,e[2].dims.length),P=[H,oe,O],ee=e.length===4?R("zero_points",12,e[3].dims.length):void 0;ee&&P.push(ee);let te=D.length,Z=F("output",e[0].dataType,te),ie=Ee(e[0].dataType),N=()=>{switch(p){case 1:return`
          let a_data0 = vec4<${ie}>(sub_a[word_offset], sub_a[word_offset + 1], sub_a[word_offset + 2], sub_a[word_offset + 3]);
          let a_data1 = vec4<${ie}>(sub_a[word_offset + 4], sub_a[word_offset + 5], sub_a[word_offset + 6], sub_a[word_offset + 7]);`;case 2:return`
          let a_data0 = vec4<${ie}>(sub_a[word_offset], sub_a[word_offset + 1]);
          let a_data1 = vec4<${ie}>(sub_a[word_offset + 2], sub_a[word_offset + 3]);`;case 4:return`
          let a_data0 = sub_a[word_offset];
          let a_data1 = sub_a[word_offset + 1];`;default:throw new Error(`${p}-component is not supported.`)}};return`
        var<workgroup> sub_a: array<${H.type.value}, ${T}>;
        var<workgroup> inter_results: array<array<${Z.type.value}, ${k}>, ${w}>;
        ${Y.declareVariables(...P,Z)}
        ${Y.mainStart([k,w,1])}
          let output_indices = ${Z.offsetToIndices(`workgroup_index * ${w}`)};
          let col = output_indices[2];
          let row = output_indices[1];
          let batch = output_indices[0];
          let n_blocks_per_col = uniforms.b_shape[1];
          let num_tiles =  (n_blocks_per_col - 1) / ${S} + 1;

          // Loop over shared dimension.
          for (var tile: u32 = 0; tile < num_tiles; tile += 1) {
            let a_col_start = tile * ${T};
            // load one tile A data into shared memory.
            for (var a_offset = local_idx; a_offset < ${T}; a_offset += ${y})
            {
              let a_col = a_col_start + a_offset;
              if (a_col < uniforms.a_shape[2])
              {
                sub_a[a_offset] = ${H.getByIndices(`${H.type.indices}(batch, row, a_col)`)};
              } else {
                sub_a[a_offset] = ${H.type.value}(0);
              }
            }
            workgroupBarrier();

            // each thread process one block
            let b_row = col + local_id.y;
            let block = tile * ${S} + local_id.x;
            ${ee?`
            let zero_point_values_per_byte: u32 = ${Math.floor(8/t.bits)}u;
            let zero_point_bytes_per_col = (n_blocks_per_col + zero_point_values_per_byte - 1u) / zero_point_values_per_byte;
            let zero_point_byte_count = b_row * zero_point_bytes_per_col + (block / zero_point_values_per_byte);
            let zero_point_word_index = zero_point_byte_count >> 0x2u;
            let zero_point_byte_offset = zero_point_byte_count & 0x3u;
            let zero_point_sub_offset: u32 = block % zero_point_values_per_byte;
            let zero_point_bits_offset = (zero_point_byte_offset << 3) + (zero_point_sub_offset * ${t.bits}u);
            let zero_point_word = ${ee.getByOffset("zero_point_word_index")} >> zero_point_bits_offset;
            let zero_point = ${ie}((zero_point_word) & ${t.bits===2?"0x3u":"0xFu"});`:`
            // The default zero point is ${Math.pow(2,t.bits-1)} for unsigned ${t.bits}-bit quantization.
            let zero_point = ${ie}(${Math.pow(2,t.bits-1).toFixed(1)});`}
            let scale = ${O.getByOffset("b_row * n_blocks_per_col + block")};
            let b_data = ${oe.getByIndices(`${oe.type.indices}(b_row, block, 0)`)};
            var word_offset = local_id.x * ${t.blockSize/p};
            for (var i: u32 = 0; i < ${g}; i++) {
              let b_value = ${g===1?"b_data":"b_data[i]"};
              ${(()=>{let Q=Math.floor(x/8),K="";for(let V=0;V<Q;V++){let $e=V*t.bits*4,Oe=$e+t.bits;K+=`
              ${N()}
              {${t.bits===2?`
                let half_word = b_value >> ${V*16}u;
                let byte_lo = half_word & 0xFFu;
                let byte_hi = (half_word >> 8u) & 0xFFu;
                let spread_word = (byte_lo & 0xFu) | ((byte_lo >> 4u) << 8u) | ((byte_hi & 0xFu) << 16u) | ((byte_hi >> 4u) << 24u);
                let b_value_lower = unpack4xU8(spread_word & 0x03030303u);
                let b_value_upper = unpack4xU8((spread_word >> 2u) & 0x03030303u);`:`
                let b_value_lower = unpack4xU8((b_value >> ${$e}u) & 0x0F0F0F0Fu);
                let b_value_upper = unpack4xU8((b_value >> ${Oe}u) & 0x0F0F0F0Fu);`}
                let b_quantized_values = mat2x4<${ie}>(${Array.from({length:4},(xe,Ae)=>`${ie}(b_value_lower[${Ae}]), ${ie}(b_value_upper[${Ae}])`).join(", ")});
                let b_dequantized_values = (b_quantized_values - mat2x4<${ie}>(${Array(8).fill("zero_point").join(",")})) * scale;
                inter_results[local_id.y][local_id.x] += ${Array.from({length:2},(xe,Ae)=>`${`dot(a_data${Ae}, b_dequantized_values[${Ae}])`}`).join(" + ")};
              }
              word_offset += ${8/p};`}return K})()}
            }
            workgroupBarrier();
          }

          if (local_idx < ${w}) {
            var output_value: ${Z.type.value} = ${Z.type.value}(0);
            for (var b = 0u; b < ${k}; b++) {
              output_value += inter_results[local_idx][b];
            }
            if (col + local_idx < uniforms.output_shape[2])
            {
              ${Z.setByIndices(`${Z.type.indices}(batch, row, col + local_idx)`,"output_value")}
            }
          }
        }`};return{name:"BlockwiseMatMulNBits32",shaderCache:{hint:`${t.blockSize};${p};${g};${k};${w}`,inputDependencies:Array(e.length).fill("rank")},getRunData:()=>({outputs:[{dims:_,dataType:f}],dispatchGroup:{x:E},programUniforms:A}),getShaderSource:q}},vh=(e,t)=>{Sd(e.inputs,t),t.blockSize===32&&e.adapterInfo.isVendor("intel")&&e.adapterInfo.isArchitecture("gen-12lp")?e.compute(Id(e.inputs,t)):e.compute(Td(e.inputs,t))},kh=e=>fe(e)}),Ed,Ad,Cd,zd,Od,Md,Rd,Bd,Sh,s_=U(()=>{"use strict";J(),ne(),re(),Ed=e=>{if(!e||e.length<1)throw new Error("Too few inputs");if(e[0].dataType!==1&&e[0].dataType!==10)throw new Error("Input type must be float or float16.");if(e.length>=2){let t=e[0].dims.length*2===e[1].dims[0];if(e.length===4&&(t=e[3].dims[0]*2===e[1].dims[0]),!t)throw new Error("The pads should be a 1D tensor of shape [2 * input_rank] or [2 * num_axes].")}},Ad=(e,t,n)=>{let r="";for(let i=t-1;i>=0;--i)r+=`
            k = i32(${e.indicesGet("indices",i)}) - ${j("uniforms.pads",i,n)};
            if (k < 0) {
              break;
            }
            if (k >= i32(${j("uniforms.x_shape",i,t)})) {
              break;
            }
            offset += k * i32(${j("uniforms.x_strides",i,t)});
        `;return`
          value = ${e.type.value}(uniforms.constant_value);
          for (var i = 0; i < 1; i++) {
            var offset = 0;
            var k = 0;
            ${r}
            value = x[offset];
          }
      `},Cd=(e,t,n)=>{let r="";for(let i=t-1;i>=0;--i)r+=`
                k = i32(${e.indicesGet("indices",i)}) - ${j("uniforms.pads",i,n)};
                if (k < 0) {
                  k = -k;
                }
                {
                  let _2n_1 = 2 * (i32(${j("uniforms.x_shape",i,t)}) - 1);
                  k = k % _2n_1;
                  if(k >= i32(${j("uniforms.x_shape",i,t)})) {
                    k = _2n_1 - k;
                  }
                }
                offset += k * i32(${j("uniforms.x_strides",i,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${r}
              value = x[offset];
          `},zd=(e,t,n)=>{let r="";for(let i=t-1;i>=0;--i)r+=`
                k = i32(${e.indicesGet("indices",i)}) - ${j("uniforms.pads",i,n)};
                if (k < 0) {
                  k = 0;
                }
                if (k >= i32(${j("uniforms.x_shape",i,t)})) {
                  k = i32(${j("uniforms.x_shape",i,t)}) - 1;
                }
                offset += k * i32(${j("uniforms.x_strides",i,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${r}
              value = x[offset];
          `},Od=(e,t,n)=>{let r="";for(let i=t-1;i>=0;--i)r+=`
                k = i32(${e.indicesGet("indices",i)}) - ${j("uniforms.pads",i,n)};
                if (k < 0)  {
                  k += i32(${j("uniforms.x_shape",i,t)}]);
                }
                if (k >= i32(${j("uniforms.x_shape",i,t)})) {
                  k -= i32(${j("uniforms.x_shape",i,t)});
                }
                offset += k * i32(${j("uniforms.x_strides",i,t)});
            `;return`
              var offset = 0;
              var k = 0;
              ${r}
              value = x[offset];
          `},Md=(e,t,n)=>{switch(n.mode){case 0:return Ad(e,t,n.pads.length);case 1:return Cd(e,t,n.pads.length);case 2:return zd(e,t,n.pads.length);case 3:return Od(e,t,n.pads.length);default:throw new Error("Invalid mode")}},Rd=(e,t)=>{let n=M.padShape(e[0].dims.slice(),t.pads),r=e[0].dims,i=M.size(n),a=[{type:12,data:i},{type:6,data:t.pads}],s=e.length>=3&&e[2].data;t.mode===0&&a.push({type:s?e[2].dataType:1,data:t.value}),a.push(...X(e[0].dims,n));let u=["rank"],l=c=>{let f=F("output",e[0].dataType,n.length),p=R("x",e[0].dataType,r.length),g=p.type.value,_=Md(f,r.length,t),y=[{name:"output_size",type:"u32"},{name:"pads",type:"i32",length:t.pads.length}];return t.mode===0&&y.push({name:"constant_value",type:s?g:"f32"}),`
            ${c.registerUniforms(y).declareVariables(p,f)}
            ${c.mainStart()}
            ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}

            let indices = ${f.offsetToIndices("global_idx")};

            var value = ${g}(0);
            ${_}
            output[global_idx] = value;
        }`};return{name:"Pad",shaderCache:{hint:`${t.mode}${s}`,inputDependencies:u},getRunData:()=>({outputs:[{dims:n,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(M.size(n)/64)},programUniforms:a}),getShaderSource:l}},Bd=(e,t)=>{if(e.length>1){let n=e[1].getBigInt64Array(),r=e.length>=3&&e[2].data?e[2].dataType===10?e[2].getUint16Array()[0]:e[2].getFloat32Array()[0]:0,i=e[0].dims.length,a=new Int32Array(2*i).fill(0);if(e.length>=4){let u=e[3].getBigInt64Array();for(let l=0;l<u.length;l++)a[Number(u[l])]=Number(n[l]),a[Number(u[l])+i]=Number(n[l+u.length])}else n.forEach((u,l)=>a[Number(l)]=Number(u));let s=[];return a.forEach(u=>s.push(u)),{mode:t.mode,value:r,pads:s}}else return t},Sh=(e,t)=>{Ed(e.inputs);let n=Bd(e.inputs,t);e.compute(Rd(e.inputs,n),{inputs:[0]})}}),pn,Ti,Ii,Ei,Ai,Nd,Dd,Ci,zi,Th,Ih,Oi,Eh,Ah,Mi,Ch,zh,Oh,Mh,o_=U(()=>{"use strict";qe(),J(),ne(),re(),pn=e=>{if(we.webgpu.validateInputContent&&(!e||e.length!==1))throw new Error("Pool ops requires 1 input.")},Ti=(e,t,n)=>{let r=t.format==="NHWC",i=e.dims.slice();r&&i.splice(1,0,i.pop());let a=Object.hasOwnProperty.call(t,"dilations"),s=t.kernelShape.slice(),u=t.strides.slice(),l=a?t.dilations.slice():[],c=t.pads.slice();nr.adjustPoolAttributes(n,i,s,u,l,c);let f=nr.computePoolOutputShape(n,i,u,l,s,c,t.autoPad,t.ceilMode),p=Object.assign({},t);a?Object.assign(p,{kernelShape:s,strides:u,pads:c,dilations:l,cacheKey:t.cacheKey}):Object.assign(p,{kernelShape:s,strides:u,pads:c,cacheKey:t.cacheKey});let g=f.slice();return g.push(g.splice(1,1)[0]),[p,r?g:f]},Ii=(e,t)=>{let n=t.format==="NHWC",r=M.size(e),i=M.size(t.kernelShape),a=[{type:12,data:r},{type:12,data:i}],s=[{name:"outputSize",type:"u32"},{name:"kernelSize",type:"u32"}];if(t.kernelShape.length<=2){let u=t.kernelShape[t.kernelShape.length-1],l=t.strides[t.strides.length-1],c=t.pads[t.pads.length/2-1],f=t.pads[t.pads.length-1],p=!!(c+f);a.push({type:12,data:u},{type:12,data:l},{type:12,data:c},{type:12,data:f}),s.push({name:"kw",type:"u32"},{name:"sw",type:"u32"},{name:"pwStart",type:"u32"},{name:"pwEnd",type:"u32"});let g=!1;if(t.kernelShape.length===2){let _=t.kernelShape[t.kernelShape.length-2],y=t.strides[t.strides.length-2],w=t.pads[t.pads.length/2-2],k=t.pads[t.pads.length-2];g=!!(w+k),a.push({type:12,data:_},{type:12,data:y},{type:12,data:w},{type:12,data:k}),s.push({name:"kh",type:"u32"},{name:"sh",type:"u32"},{name:"phStart",type:"u32"},{name:"phEnd",type:"u32"})}return[a,s,!0,p,g]}else{if(n)throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");let u=M.computeStrides(t.kernelShape);a.push({type:12,data:u},{type:12,data:t.pads},{type:12,data:t.strides}),s.push({name:"kernelStrides",type:"u32",length:u.length},{name:"pads",type:"u32",length:t.pads.length},{name:"strides",type:"u32",length:t.strides.length});let l=t.pads.reduce((c,f)=>c+f);return[a,s,!!l,!1,!1]}},Ei=(e,t,n,r,i,a,s,u,l,c,f,p)=>{let g=i.format==="NHWC",_=t.type.value,y=F("output",t.type.tensor,r);if(i.kernelShape.length<=2){let w="",k="",x="",b=n-(g?2:1);if(f?w=`
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${b}] = indices[${b}] * uniforms.sw - uniforms.pwStart + i;
                  if (xIndices[${b}] < 0 || xIndices[${b}]
                      >= uniforms.x_shape[${b}]) {
                    pad++;
                    continue;
                  }
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${a}
                }`:w=`
                for (var i: u32 = 0u; i < uniforms.kw; i++) {
                  xIndices[${b}] = indices[${b}] * uniforms.sw - uniforms.pwStart + i;
                  let x_val = x[${t.indicesToOffset("xIndices")}];
                  ${a}
                }`,i.kernelShape.length===2){let T=n-(g?3:2);p?k=`
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${T}] = indices[${T}] * uniforms.sh - uniforms.phStart + j;
                  if (xIndices[${T}] < 0 || xIndices[${T}] >= uniforms.x_shape[${T}]) {
                    pad += i32(uniforms.kw);
                    continue;
                  }
              `:k=`
                for (var j: u32 = 0u; j < uniforms.kh; j++) {
                  xIndices[${T}] = indices[${T}] * uniforms.sh - uniforms.phStart + j;
                `,x=`
              }
            `}return`
            ${e.registerUniforms(l).declareVariables(t,y)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}

              let indices = ${y.offsetToIndices("global_idx")};
              var xIndices = ${y.offsetToIndices("global_idx")};

              var value = ${_}(${u});
              var pad = 0;
              ${k}
              ${w}
              ${x}
              ${s}

              output[global_idx] = value;
            }`}else{if(g)throw new Error("Pooling with kernelShape.length > 2 is not supported for NHWC format.");let w=i.kernelShape.length,k=i.pads.length,x="";return c?x=`
                if (xIndices[j] >= uniforms.x_shape[j]) {
                  pad++;
                  isPad = true;
                  break;
                }
              }
              if (!isPad) {
                let x_val = x[${t.indicesToOffset("xIndices")}];
                ${a}
              }`:x=`
              }
              let x_val = x[${t.indicesToOffset("xIndices")}];
              ${a}
            `,`
            ${e.registerUniforms(l).declareVariables(t,y)}

            ${e.mainStart()}
              ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
              let indices = ${y.offsetToIndices("global_idx")};
              var xIndices = ${y.offsetToIndices("global_idx")};

              var offsets: array<u32, ${w}>;

              var value = ${_}(${u});
              var pad = 0;
              var isPad = false;

              for (var i: u32 = 0u; i < uniforms.kernelSize; i++) {
                var offset = i;
                for (var j = 0u; j < ${w-1}u; j++) {
                  offsets[j] = offset / ${j("uniforms.kernelStrides","j",w)};
                  offset -= offsets[j] * ${j("uniforms.kernelStrides","j",w)};
                }
                offsets[${w-1}] = offset;

                isPad = false;
                for (var j = ${n-w}u; j < ${n}u; j++) {
                  xIndices[j] = indices[j] * ${j("uniforms.strides",`j - ${n-w}u`,w)}
                    + offsets[j - ${n-w}u] - ${j("uniforms.pads","j - 2u",k)};
                  ${x}
              }
              ${s}

              output[global_idx] = value;
            }`}},Ai=e=>`${e.format};${e.ceilMode};${e.autoPad};${e.kernelShape.length}`,Nd=e=>`${Ai(e)};${e.countIncludePad}`,Dd=e=>`${Ai(e)};${e.storageOrder};${e.dilations}`,Ci=e=>({format:e.format,autoPad:["NOTSET","VALID","SAME_UPPER","SAME_LOWER"][e.auto_pad],ceilMode:e.ceil_mode,kernelShape:e.kernel_shape,strides:e.strides,pads:e.pads}),zi=(e,t,n,r)=>{let[i,a]=Ti(t,r,n),s=R("x",t.dataType,t.dims.length),u=s.type.value,l="value += x_val;",c="";i.countIncludePad?c+=`value /= ${u}(uniforms.kernelSize);`:c+=`value /= ${u}(i32(uniforms.kernelSize) - pad);`;let[f,p,g,_,y]=Ii(a,i);f.push(...X(t.dims,a));let w=["rank"];return{name:e,shaderCache:{hint:`${r.cacheKey};${g};${_};${y}`,inputDependencies:w},getRunData:()=>({outputs:[{dims:a,dataType:t.dataType}],dispatchGroup:{x:Math.ceil(M.size(a)/64)},programUniforms:f}),getShaderSource:k=>Ei(k,s,t.dims.length,a.length,i,l,c,0,p,g,_,y)}},Th=e=>{let t=e.count_include_pad!==0,n=Ci(e);if(n.ceilMode!==0)throw new Error("ceil_mode output-shape is computed, but ceil_mode kernel execution (padding/divisor) is not yet implemented in the WebGPU AveragePool kernel");let r={countIncludePad:t,...n,cacheKey:""};return{...r,cacheKey:Nd(r)}},Ih=(e,t)=>{pn(e.inputs),e.compute(zi("AveragePool",e.inputs[0],!1,t))},Oi={autoPad:"",ceilMode:0,countIncludePad:!1,kernelShape:[],strides:[],pads:[],storageOrder:0,dilations:[]},Eh=e=>{let t=e.format;return{format:t,...Oi,cacheKey:t}},Ah=(e,t)=>{pn(e.inputs),e.compute(zi("GlobalAveragePool",e.inputs[0],!0,t))},Mi=(e,t,n,r)=>{let[i,a]=Ti(t,r,n),s=`
      value = max(x_val, value);
    `,u="",l=R("x",t.dataType,t.dims.length),c=["rank"],[f,p,g,_,y]=Ii(a,i);return f.push(...X(t.dims,a)),{name:e,shaderCache:{hint:`${r.cacheKey};${g};${_};${y}`,inputDependencies:c},getRunData:()=>({outputs:[{dims:a,dataType:t.dataType}],dispatchGroup:{x:Math.ceil(M.size(a)/64)},programUniforms:f}),getShaderSource:w=>Ei(w,l,t.dims.length,a.length,i,s,u,t.dataType===10?-65504:-1e5,p,g,_,y)}},Ch=(e,t)=>{pn(e.inputs),e.compute(Mi("MaxPool",e.inputs[0],!1,t))},zh=e=>{let t=e.storage_order,n=e.dilations,r=Ci(e);if(t!==0)throw new Error("column major storage order is not yet supported for MaxPool");if(r.ceilMode!==0)throw new Error("ceil_mode output-shape is computed, but ceil_mode kernel execution (padding) is not yet implemented in the WebGPU MaxPool kernel");let i={storageOrder:t,dilations:n,...r,cacheKey:""};return{...i,cacheKey:Dd(i)}},Oh=e=>{let t=e.format;return{format:t,...Oi,cacheKey:t}},Mh=(e,t)=>{pn(e.inputs),e.compute(Mi("GlobalMaxPool",e.inputs[0],!0,t))}}),Ud,Pd,Rh,Bh,u_=U(()=>{"use strict";J(),ne(),Se(),re(),Ud=(e,t)=>{if(e.length<2||e.length>3)throw new Error("DequantizeLinear requires 2 or 3 inputs.");if(e.length===3&&e[1].dims===e[2].dims)throw new Error("x-scale and x-zero-point must have the same shape.");if(e.length===3&&e[0].dataType!==e[2].dataType)throw new Error("x and x-zero-point must have the same data type.");if(e[1].dims.length!==0&&e[1].dims.length!==1&&e[1].dims.length!==e[0].dims.length)throw new Error("scale input must be a scalar, a 1D tensor, or have the same rank as the input tensor.");if(e.length>2){if(e[0].dataType!==e[2].dataType)throw new Error("x and x-zero-point must have the same data type.");if(e[1].dims.length!==e[2].dims.length)throw new Error("scale and zero-point inputs must have the same rank.");if(!e[1].dims.map((n,r)=>n===e[2].dims[r]).reduce((n,r)=>n&&r,!0))throw new Error("scale and zero-point inputs must have the same shape.")}if(t.blockSize>0){if(e[1].dims.length===0||e[1].dims.length===1&&e[1].dims[0]===1)throw new Error("blockSize must be set only for block quantization.");if(!e[1].dims.map((i,a)=>a===t.axis||i===e[0].dims[a]).reduce((i,a)=>i&&a,!0))throw new Error("For block qunatization, scale input shape to match the input shape except for the axis");if(e[1].dims.length!==e[0].dims.length)throw new Error("For block qunatization the scale input rank must be the same as the x rank.");let n=e[0].dims[t.axis],r=e[1].dims[t.axis];if(t.blockSize<Math.ceil(n/r)||t.blockSize>Math.ceil(n/(r-1)-1))throw new Error("blockSize must be with in the range [ceil(dI / Si), ceil(dI / (Si - 1) - 1)].")}},Pd=(e,t)=>{let n=M.normalizeAxis(t.axis,e[0].dims.length),r=e[0].dataType,i=r===3,a=e[0].dims,s=e[1].dataType,u=M.size(a),l=r===3||r===2,c=l?[Math.ceil(M.size(e[0].dims)/4)]:e[0].dims,f=e[1].dims,p=e.length>2?e[2]:void 0,g=p?l?[Math.ceil(M.size(p.dims)/4)]:p.dims:void 0,_=f.length===0||f.length===1&&f[0]===1,y=_===!1&&f.length===1,w=ke(u),k=_&&(!l||w===4),x=k?w:1,b=k&&!l?w:1,T=R("input",l?12:r,c.length,b),S=R("scale",s,f.length),E=p?R("zero_point",l?12:r,g.length):void 0,A=F("output",s,a.length,x),z=[T,S];E&&z.push(E);let v=[c,f];p&&v.push(g);let D=[{type:12,data:u/x},{type:12,data:n},{type:12,data:t.blockSize},...X(...v,a)],q=Y=>{let W=[{name:"output_size",type:"u32"},{name:"axis",type:"u32"},{name:"block_size",type:"u32"}];return`
      ${Y.registerUniforms(W).declareVariables(...z,A)}
      ${Y.mainStart()}
          ${Y.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
          let output_indices = ${A.offsetToIndices("global_idx")};

          // Set input x
          ${l?`
            let input = ${T.getByOffset("global_idx / 4")};
            let x_vec = ${i?"unpack4xI8(input)":"unpack4xU8(input)"};
            let x_value = ${x===1?"x_vec[global_idx % 4]":"x_vec"};`:`let x_value = ${T.getByOffset("global_idx")};`};

          // Set scale input
          ${_?`let scale_value= ${S.getByOffset("0")}`:y?`
            let scale_index = ${A.indicesGet("output_indices","uniforms.axis")};
            let scale_value= ${S.getByOffset("scale_index")};`:`
            var scale_indices: ${S.type.indices} = output_indices;
            let index = ${S.indicesGet("scale_indices","uniforms.axis")} / uniforms.block_size;
            ${S.indicesSet("scale_indices","uniforms.axis","index")};
            let scale_value= ${S.getByIndices("scale_indices")};`};

          // Set zero-point input
          ${E?_?l?`
                let zero_point_input = ${E.getByOffset("0")};
                let zero_point_vec =  ${i?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value= zero_point_vec[0]`:`let zero_point_value = ${E.getByOffset("0")}`:y?l?`
                let zero_point_index = ${A.indicesGet("output_indices","uniforms.axis")};
                let zero_point_input = ${E.getByOffset("zero_point_index / 4")};
                let zero_point_vec =  ${i?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_index % 4]`:`
                let zero_point_index = ${A.indicesGet("output_indices","uniforms.axis")};
                let zero_point_value = ${E.getByOffset("zero_point_index")};`:l?`
                let zero_point_offset = ${S.indicesToOffset("scale_indices")};
                let zero_point_input = ${E.getByOffset("zero_point_offset / 4")};
                let zero_point_vec = ${i?"unpack4xI8(zero_point_input)":"unpack4xU8(zero_point_input)"};
                let zero_point_value = zero_point_vec[zero_point_offset % 4];`:`let zero_point_value = ${E.getByIndices("scale_indices")};`:`let zero_point_value = ${l?i?"i32":"u32":T.type.value}(0);`};
      // Compute and write output
      ${A.setByOffset("global_idx",`${A.type.value}(x_value - zero_point_value) * scale_value`)};
      }`};return{name:"DequantizeLinear",shaderCache:{hint:t.cacheKey,inputDependencies:E?["rank","rank","rank"]:["rank","rank"]},getShaderSource:q,getRunData:()=>({outputs:[{dims:a,dataType:s}],dispatchGroup:{x:Math.ceil(u/x/64),y:1,z:1},programUniforms:D})}},Rh=(e,t)=>{Ud(e.inputs,t),e.compute(Pd(e.inputs,t))},Bh=e=>fe({axis:e.axis,blockSize:e.blockSize})}),Ld,qd,Nh,l_=U(()=>{"use strict";qe(),J(),re(),Ld=(e,t,n)=>{let r=e===t,i=e<t&&n<0,a=e>t&&n>0;if(r||i||a)throw new Error("Range these inputs' contents are invalid.")},qd=(e,t,n,r)=>{let i=Math.abs(Math.ceil((t-e)/n)),a=[i],s=i,u=[{type:12,data:s},{type:r,data:e},{type:r,data:n},...X(a)],l=c=>{let f=F("output",r,a.length),p=f.type.value,g=[{name:"outputSize",type:"u32"},{name:"start",type:p},{name:"delta",type:p}];return`
        ${c.registerUniforms(g).declareVariables(f)}
        ${c.mainStart()}
        ${c.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
        output[global_idx] = uniforms.start + ${p}(global_idx) * uniforms.delta;
      }`};return{name:"Range",shaderCache:{hint:`${r}`},getShaderSource:l,getRunData:()=>({outputs:[{dims:a,dataType:r}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:u})}},Nh=e=>{let t=0,n=0,r=0;e.inputs[0].dataType===6?(t=e.inputs[0].getInt32Array()[0],n=e.inputs[1].getInt32Array()[0],r=e.inputs[2].getInt32Array()[0]):e.inputs[0].dataType===1&&(t=e.inputs[0].getFloat32Array()[0],n=e.inputs[1].getFloat32Array()[0],r=e.inputs[2].getFloat32Array()[0]),we.webgpu.validateInputContent&&Ld(t,n,r),e.compute(qd(t,n,r,e.inputs[0].dataType),{inputs:[]})}}),Wd,Gd,Dh,Uh,d_=U(()=>{"use strict";J(),ne(),Se(),re(),Wd=(e,t,n,r)=>{if(e!=="none"&&r!=="i32"&&r!=="u32"&&r!=="f32")throw new Error(`Input ${r} is not supported with reduction ${e}.`);let i=`{
                var oldValue = 0;
                loop {
                  let newValueF32 =`,a=`;
                  let newValue = bitcast<i32>(newValueF32);
                  let res = atomicCompareExchangeWeak(&${t}, oldValue, newValue);
                  if res.exchanged {
                    break;
                  }
                  oldValue = res.old_value;
                }
              }`;switch(e){case"none":return`${t}=${n};`;case"add":return r==="i32"||r==="u32"?`atomicAdd(&${t}, bitcast<${r}>(${n}));`:`
              ${i}bitcast<${r}>(oldValue) + (${n})${a}`;case"max":return r==="i32"||r==="u32"?`atomicMax(&${t}, bitcast<${r}>(${n}));`:`
                ${i}max(bitcast<f32>(oldValue), (${n}))${a}`;case"min":return r==="i32"||r==="u32"?`atomicMin(&${t}, bitcast<${r}>(${n}));`:`${i}min(bitcast<${r}>(oldValue), (${n}))${a}`;case"mul":return`${i}(bitcast<${r}>(oldValue) * (${n}))${a}`;default:throw new Error(`Reduction ${e} is not supported.`)}},Gd=(e,t)=>{let n=e[0].dims,r=e[1].dims,i=n,a=1,s=Math.ceil(M.sizeToDimension(r,r.length-1)/a),u=r[r.length-1],l=M.sizeFromDimension(n,u),c=[{type:12,data:s},{type:12,data:u},{type:12,data:l},...X(e[1].dims,e[2].dims,i)],f=p=>{let g=R("indices",e[1].dataType,e[1].dims.length),_=R("updates",e[2].dataType,e[2].dims.length,a),y=t.reduction!=="none"&&t.reduction!==""?up("output",e[0].dataType,i.length):F("output",e[0].dataType,i.length,a);return`
      ${p.registerUniform("output_size","u32").registerUniform("last_index_dimension","u32").registerUniform("num_updates_elements","u32").declareVariables(g,_,y)}
      ${p.mainStart()}
        ${p.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
  var data_offset = 0u;
  let indices_start = uniforms.last_index_dimension * global_idx;
  let indices_end = indices_start + uniforms.last_index_dimension;
  for (var i = indices_start; i < indices_end; i++) {
    var index = i32(indices[i].x);
    ${e[0].dims.length===1?`
    let element_count_dim = uniforms.output_strides;
    let dim_value = uniforms.output_shape;`:`
    let element_count_dim = uniforms.output_strides[i - indices_start];
    let dim_value = uniforms.output_shape[i - indices_start];`}
    if (index >= 0) {
      if (index >= i32(dim_value)) {
        index = i32(dim_value - 1);
      }
    } else {
      if (index < -i32(dim_value)) {
        index = 0;
      } else {
        index += i32(dim_value);
      }
    }
    data_offset += u32((u32(index) * element_count_dim));
  }

  for (var i = 0u; i < uniforms.num_updates_elements; i++) {
    let value = updates[uniforms.num_updates_elements * global_idx + i];
    ${Wd(t.reduction,"output[data_offset + i]","value",y.type.value)}
  }

      }`};return{name:"ScatterND",shaderCache:{hint:`${t.cacheKey}_${t.reduction}`,inputDependencies:["rank","rank"]},getRunData:()=>({outputs:[{dims:i,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(s/64)},programUniforms:c}),getShaderSource:f}},Dh=e=>fe({reduction:e.reduction}),Uh=(e,t)=>{e.compute(Gd(e.inputs,t),{inputs:[e.inputs[1],e.inputs[2]],outputs:[]})}}),Fd,Vd,Hd,Ri,jd,Kd,Xd,Yd,Zd,Qd,Jd,ec,Bi,tc,nc,rc,ic,ac,Ph,Lh,c_=U(()=>{"use strict";J(),ne(),Se(),re(),Fd=(e,t)=>{if(e.every(n=>n>0||(()=>{throw new Error("Resize requires scales input values to be positive")})),e.length>0){if(t.mode==="linear"){if(!(e.length===2||e.length===3||e.length===4&&e[0]===1&&e[1]===1||e.length===4&&e[0]===1&&e[3]===1||e.length===5&&e[0]===1&&e[1]===1))throw new Error(`For linear mode, Resize requires scales to be 2D, 3D, 4D with either two outermost or one innermost and
            one outermost scale values equal to 1, or 5D with two outermost scale values equal to 1`)}else if(t.mode==="cubic"&&!(e.length===2||e.length===4&&e[0]===1&&e[1]===1||e.length===4&&e[0]===1&&e[3]===1))throw new Error("Resize requires scales input size to be 2 or 4 for cubic mode")}},Vd=(e,t,n)=>{t.every(i=>i>=0&&i<n||(()=>{throw new Error("Resize requires axes input values to be positive and less than rank")}));let r=new Array(n).fill(1);return t.forEach((i,a)=>r[i]=e[a]),r},Hd=(e,t,n,r,i,a)=>{let[s,u,l]=n>10?[1,2,3]:[-1,e.length>1?1:-1,-1],c=e[0].dims.length;if(s>0&&e.length>s&&e[s].dims.length>0)e[s].getFloat32Array().forEach(f=>a.push(f));else if(t.coordinateTransformMode==="tf_crop_and_resize")throw new Error("Resize requires RoI input to be specified when coordinateTransformMode is tfCropAndResize");if(u>0&&e.length>u&&e[u].dims.length===1&&e[u].dims[0]>0){if(e[u].getFloat32Array().forEach(f=>r.push(f)),r.length!==0&&r.length!==c&&n>=18&&r.length!==t.axes.length)throw new Error("Resize requires scales input size to be same as input rank or axes size for opset 18 and up");Fd(r,t),t.axes.length>0&&Vd(r,t.axes,c).forEach((f,p)=>r[p]=f)}if(l>0&&e.length>l&&e[l].dims.length===1&&e[l].dims[0]>0&&(e[l].getBigInt64Array().forEach(f=>i.push(Number(f))),i.length!==0&&i.length!==c&&n>=18&&i.length!==t.axes.length))throw new Error("Resize requires sizes input size to be same as input rank or axes size for opset 18 and up");if(t.axes.length>0){if(r.length!==0&&r.length!==t.axes.length)throw new Error('Resize requires "scales" input size to be of axes rank when axes attributes is specified');if(i.length!==0&&i.length!==t.axes.length)throw new Error('Resize requires "sizes" input size to be of rank axes rank when axes attributes is specified')}if(typeof r<"u"&&typeof i<"u"&&r.length>0&&i.length>c)throw new Error("Resize requires only of scales or sizes to be specified")},Ri=(e,t,n,r)=>`
  // The whole part and the fractional part are calculated separately due to inaccuracy of floating
  // point division. As an example, f32(21) / f32(7) may evaluate to 2.99... instead of 3, causing an
  // offset-by-one error later in floor().
  let big = (${e}) * (${t});
  let whole = ${r}(big / (${n}));
  let fract = ${r}(big % (${n})) / ${r}(${n});
  return whole + fract;
`,jd=(e,t)=>`fn getOriginalCoordinateFromResizedCoordinate(xResized: u32, xScale: f32, lengthResized: u32,
     lengthOriginal: u32, roiStart: f32, roiEnd: f32) -> ${t} { `+(()=>{switch(e){case"asymmetric":return`
          if (xScale < 1.0 || floor(xScale) != xScale) {
            return ${t}(xResized) / ${t}(xScale);
          } else {
            ${Ri("xResized","lengthOriginal","lengthResized",t)}
          }
        `;case"pytorch_half_pixel":return`if (lengthResized > 1) {
                    return (${t}(xResized) + 0.5) / ${t}(xScale) - 0.5;
                  } else {
                    return 0.0;
                  }`;case"tf_half_pixel_for_nn":return`return (${t}(xResized) + 0.5) / ${t}(xScale);`;case"align_corners":return`if (lengthResized == 1) {
                    return 0.0;
                  } else {
                    ${Ri("xResized","lengthOriginal - 1","lengthResized - 1",t)}
                  }`;case"tf_crop_and_resize":return`if (lengthResized > 1) {
                    return ${t}(roiStart) * ${t}(lengthOriginal - 1) +
                        (${t}(xResized) * ${t}(roiEnd - roiStart) * ${t}(lengthOriginal - 1)) /
                        ${t}(lengthResized - 1);
                  } else {
                    return 0.5 * ${t}(roiStart + roiEnd) * ${t}(lengthOriginal - 1);
                  }`;case"half_pixel_symmetric":return`const outputWidth = ${t}xScale * ${t}(lengthResized);
                  const adjustment = ${t}(lengthResized) / outputWidth;
                  const center = ${t}(lengthOriginal) / 2;
                  const offset = center * (1 - adjustment);
                  return offset + ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;case"half_pixel":return`return ((${t}(xResized) + 0.5) / ${t}(xScale)) - 0.5;`;default:throw new Error(`Coordinate transform mode ${e} is not supported`)}})()+"}",Kd=(e,t,n)=>`fn getNearestPixelFromOriginal(xOriginal: ${n}, isDownSample: bool) -> ${n} {`+(()=>{switch(e){case"round_prefer_ceil":return"if (fract(xOriginal) == 0.5) {             return ceil(xOriginal);           } else {             return round(xOriginal);           }";case"floor":return"return floor(xOriginal);";case"ceil":return"return ceil(xOriginal);";case"round_prefer_floor":return"if (fract(xOriginal) == 0.5) {                     return floor(xOriginal);                   } else {                     return round(xOriginal);                   }";default:if(t<11)return"if (isDownSample)                     {                       return ceil(xOriginal);                     } else {                       return xOriginal;                     }";throw new Error(`Nearest mode ${e} is not supported`)}})()+"}",Xd=(e,t,n)=>{let r=new Array(n).fill(0).concat(new Array(n).fill(1)),i=e.length===0?r:e.slice();return t.length>0?(t.forEach((a,s)=>{r[a]=i[s],r[s+n]=i[t.length+s]}),r):i},Yd=(e,t,n,r)=>{let i=[];if(n.length>0)if(r.length>0){if(e.forEach(a=>i.push(a)),Math.max(...r)>e.length)throw new Error("axes is out of bound");r.forEach((a,s)=>i[a]=n[s])}else n.forEach(a=>i.push(a));else{if(t.length===0)throw new Error("Resize requires either scales or sizes.");i=e.map((a,s)=>Math.round(a*t[s]))}return i},Zd=(e,t,n)=>{let r=(()=>{switch(n.keepAspectRatioPolicy){case"not_larger":return n.axes.length>0?Math.min(...n.axes.map(a=>t[a]),Number.MAX_VALUE):Math.min(...t,Number.MAX_VALUE);case"not_smaller":return n.axes.length>0?Math.max(...n.axes.map(a=>t[a]),Number.MIN_VALUE):Math.max(...t,Number.MIN_VALUE);default:throw new Error(`Keep aspect ratio policy ${n.keepAspectRatioPolicy} is not supported`)}})();t.fill(1,0,t.length);let i=e.slice();return n.axes.length>0?(n.axes.forEach(a=>t[a]=r),n.axes.forEach(a=>i[a]=Math.round(e[a]*t[a]))):(t.fill(r,0,t.length),i.forEach((a,s)=>i[s]=Math.round(a*t[s]))),i},Qd=(e,t,n,r,i)=>`
    fn calculateOriginalIndicesFromOutputIndices(output_indices: ${e.type.indices}) -> array<${e.type.value}, ${n.length}> {
      var original_indices: array<${e.type.value}, ${n.length}>;
      for (var i:u32 = 0; i < ${n.length}; i++) {
        var output_index = ${e.indicesGet("output_indices","i")};
        var scale = ${j("uniforms.scales","i",r)};
        var roi_low = ${j("uniforms.roi","i",i)};
        var roi_hi = ${j("uniforms.roi",`i + ${t.length}`,i)};
        if (scale == 1.0) {
          original_indices[i] = ${e.type.value}(output_index);
        } else {
          var input_shape_i = ${j("uniforms.input_shape","i",t.length)};
          var output_shape_i = ${j("uniforms.output_shape","i",n.length)};
          original_indices[i] = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                           input_shape_i, roi_low, roi_hi);
        }
      }
      return original_indices;
    }`,Jd=(e,t,n,r,i,a,s)=>`
    fn calculateInputIndicesFromOutputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
      var input_indices: ${e.type.indices};
      for (var i:u32 = 0; i < ${r.length}; i++) {
        var output_index = ${t.indicesGet("output_indices","i")};
        var input_index: u32;
        var scale = ${j("uniforms.scales","i",i)};
        if (scale == 1.0) {
          input_index = output_index;
        } else {
          var roi_low = ${j("uniforms.roi","i",a)};
          var roi_hi = ${j("uniforms.roi",`i + ${n.length}`,a)};
          var input_shape_i = ${j("uniforms.input_shape","i",n.length)};
          var output_shape_i = ${j("uniforms.output_shape","i",r.length)};
          var original_idx = getOriginalCoordinateFromResizedCoordinate(output_index, scale, output_shape_i,
                                                                        input_shape_i, roi_low, roi_hi);
          if (!${s} || (original_idx >= 0 && original_idx < ${t.type.value}(input_shape_i))) {
            if (original_idx < 0) {
              input_index = 0;
            } else if (original_idx > ${t.type.value}(input_shape_i - 1)) {
              input_index = input_shape_i - 1;
            } else {
              input_index = u32(getNearestPixelFromOriginal(original_idx, scale < 1));
            }
          } else {
            input_index = u32(original_idx);
          }
        }
        ${e.indicesSet("input_indices","i","input_index")}
      }
      return input_indices;
    }`,ec=(e,t)=>`
    fn checkInputIndices(input_indices: ${e.type.indices}) -> bool {
      for (var i:u32 = 0; i < ${t.length}; i++) {
        var input_index = ${e.indicesGet("input_indices","i")};
        if (input_index < 0 || input_index >= ${j("uniforms.input_shape","i",t.length)}) {
          return false;
        }
      }
      return true;
    }`,Bi=(e,t,n,r)=>e.rank>r?`
    ${e.indicesSet("input_indices",t,"channel")};
    ${e.indicesSet("input_indices",n,"batch")};
`:"",tc=(e,t,n,r,i)=>{let[a,s,u,l]=n.length===2?[-1,0,1,-1]:[0,2,3,1],c=e.type.value;return`
    fn getInputValue(batch: u32, channel: u32, row: u32, col: u32) -> ${c} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices",s,`max(0, min(row, ${n[s]} - 1))`)};
      ${e.indicesSet("input_indices",u,`max(0, min(col, ${n[u]} - 1))`)};
      ${Bi(e,l,a,2)}
      return ${e.getByIndices("input_indices")};
    }

    fn bilinearInterpolation(output_indices: ${t.type.indices}) -> ${c} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var row:${c} = originalIndices[${s}];
      var col:${c} = originalIndices[${u}];
      ${r?`if (row < 0 || row > (${n[s]} - 1) || col < 0 || col > (${n[u]} - 1)) {
        return ${i};
      }`:""};
      row = max(0, min(row, ${n[s]} - 1));
      col = max(0, min(col, ${n[u]} - 1));
      var row1: u32 = u32(row);
      var col1: u32 = u32(col);
      var row2: u32 = u32(row + 1);
      var col2: u32 = u32(col + 1);
      var channel: u32 = ${n.length>2?`u32(originalIndices[${l}])`:"0"};
      var batch: u32 =  ${n.length>2?`u32(originalIndices[${a}])`:"0"};
      var x11: ${c} = getInputValue(batch, channel, row1, col1);
      var x12: ${c} = getInputValue(batch, channel, row1, col2);
      var x21: ${c} = getInputValue(batch, channel, row2, col1);
      var x22: ${c} = getInputValue(batch, channel, row2, col2);
      var dx1: ${c} = abs(row - ${c}(row1));
      var dx2: ${c} = abs(${c}(row2) - row);
      var dy1: ${c} = abs(col - ${c}(col1));
      var dy2: ${c} = abs(${c}(col2) - col);
      if (row1 == row2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (col1 == col2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      return (x11 * dx2 * dy2 + x12 * dx2 * dy1 + x21 * dx1 * dy2 + x22 * dx1 * dy1);
    }`},nc=(e,t,n,r,i,a,s,u,l,c)=>{let f=n.length===2,p=!0,[g,_]=f?[0,1]:p?[2,3]:[1,2],y=e.type.value,w=k=>{let x=k===g?"row":"col";return`
      fn ${x}CubicInterpolation(input_indices: ${e.type.indices}, output_indices: ${t.type.indices}) -> ${y} {
        var output_index = ${t.indicesGet("output_indices",k)};
        var originalIdx: ${y} = getOriginalCoordinateFromResizedCoordinate(output_index, ${i[k]},
        ${r[k]}, ${n[k]}, ${a[k]}, ${a[k]} + ${n.length});
        var fractOriginalIdx: ${y} = originalIdx - floor(originalIdx);
        var coefs = getCubicInterpolationCoefs(fractOriginalIdx);

        if (${u} && (originalIdx < 0 || originalIdx > (${n[k]} - 1))) {
          return ${l};
        }
        var data: array<${y}, 4> = array<${y}, 4>(0.0, 0.0, 0.0, 0.0);
        for (var i: i32 = -1; i < 3; i++) {
          var ${x}: ${y} = originalIdx + ${y}(i);
          if (${x} < 0 || ${x} >= ${n[k]}) {
            ${c?`coefs[i + 1] = 0.0;
                        continue;`:u?`return ${l};`:`${x} = max(0, min(${x}, ${n[k]} - 1));`};
          }
        var input_indices_copy: ${e.type.indices} = input_indices;
          ${e.indicesSet("input_indices_copy",k,`u32(${x})`)};
          data[i + 1] = ${k===g?e.getByIndices("input_indices_copy"):"rowCubicInterpolation(input_indices_copy, output_indices)"};
        }
        return cubicInterpolation1D(data, coefs);
      }`};return`
    ${w(g)};
    ${w(_)};
  fn getCubicInterpolationCoefs(s: ${y}) -> array<${y}, 4> {
    var absS = abs(s);
    var coeffs: array<${y}, 4> = array<${y}, 4>(0.0, 0.0, 0.0, 0.0);
    var oneMinusAbsS: ${y} = 1.0 - absS;
    var twoMinusAbsS: ${y} = 2.0 - absS;
    var onePlusAbsS: ${y} = 1.0 + absS;
    coeffs[0] = ((${s} * onePlusAbsS - 5 * ${s}) * onePlusAbsS + 8 * ${s}) * onePlusAbsS - 4 * ${s};
    coeffs[1] = ((${s} + 2) * absS - (${s} + 3)) * absS * absS + 1;
    coeffs[2] = ((${s} + 2) * oneMinusAbsS - (${s} + 3)) * oneMinusAbsS * oneMinusAbsS + 1;
    coeffs[3] = ((${s} * twoMinusAbsS - 5 * ${s}) * twoMinusAbsS + 8 * ${s}) * twoMinusAbsS - 4 * ${s};
    return coeffs;
  }

  fn cubicInterpolation1D(x: array<${y}, 4>, coefs: array<${y}, 4>) -> ${y} {
    var coefsSum: ${y} = coefs[0] + coefs[1] + coefs[2] + coefs[3];
    return (x[0] * coefs[0] + x[1] * coefs[1]+ x[2] * coefs[2]+ x[3] * coefs[3]) / coefsSum;
  }

  fn bicubicInterpolation(output_indices: ${t.type.indices}) -> ${y} {
    var input_indices: ${e.type.indices} = output_indices;
    return colCubicInterpolation(input_indices, output_indices);
  }
    `},rc=(e,t,n,r,i)=>{let[a,s,u,l,c]=n.length===3?[-1,0,1,2,-1]:[0,2,3,4,1],f=e.type.value;return`
    fn getInputValue(batch: u32, channel: u32, depth:u32, height: u32, width: u32) -> ${f} {
      var input_indices: ${e.type.indices};
      ${e.indicesSet("input_indices",s,`max(0, min(depth, ${n[s]} - 1))`)};
      ${e.indicesSet("input_indices",u,`max(0, min(height, ${n[u]} - 1))`)};
      ${e.indicesSet("input_indices",l,`max(0, min(width, ${n[l]} - 1))`)};
      ${Bi(e,c,a,3)}
      return ${e.getByIndices("input_indices")};
    }

    fn trilinearInterpolation(output_indices: ${t.type.indices}) -> ${f} {
      var originalIndices = calculateOriginalIndicesFromOutputIndices(output_indices);
      var depth:${f} = originalIndices[${s}];
      var height:${f} = originalIndices[${u}];
      var width:${f} = originalIndices[${l}];
      ${r?`if (depth < 0 || depth > (${n[s]} - 1) || height < 0 || height > (${n[u]} - 1) || width < 0 || (width > ${n[l]} - 1)) {
      return ${i};
        }`:""};

    depth = max(0, min(depth, ${n[s]} - 1));
      height = max(0, min(height, ${n[u]} - 1));
      width = max(0, min(width, ${n[l]} - 1));
      var depth1: u32 = u32(depth);
      var height1: u32 = u32(height);
      var width1: u32 = u32(width);
      var depth2: u32 = u32(depth + 1);
      var height2: u32 = u32(height + 1);
      var width2: u32 = u32(width + 1);
      var channel: u32 = ${n.length>3?`u32(originalIndices[${c}])`:"0"};
      var batch: u32 =  ${n.length>3?`u32(originalIndices[${a}])`:"0"};

      var x111: ${f} = getInputValue(batch, channel, depth1, height1, width1);
      var x112: ${f} = getInputValue(batch, channel, depth1, height1, width2);
      var x121: ${f} = getInputValue(batch, channel, depth1, height2, width1);
      var x122: ${f} = getInputValue(batch, channel, depth1, height2, width2);
      var x211: ${f} = getInputValue(batch, channel, depth2, height1, width1);
      var x212: ${f} = getInputValue(batch, channel, depth2, height1, width2);
      var x221: ${f} = getInputValue(batch, channel, depth2, height2, width1);
      var x222: ${f} = getInputValue(batch, channel, depth2, height2, width2);
      var dx1: ${f} = abs(depth - ${f}(depth1));
      var dx2: ${f} = abs(${f}(depth2) - depth);
      var dy1: ${f} = abs(height - ${f}(height1));
      var dy2: ${f} = abs(${f}(height2) - height);
      var dz1: ${f} = abs(width - ${f}(width1));
      var dz2: ${f} = abs(${f}(width2) - width);
      if (depth1 == depth2) {
        dx1 = 0.5;
        dx2 = 0.5;
      }
      if (height1 == height2) {
        dy1 = 0.5;
        dy2 = 0.5;
      }
      if (width1 == width2) {
        dz1 = 0.5;
        dz2 = 0.5;
      }
      return (x111 * dx2 * dy2 * dz2 + x112 * dx2 * dy2 * dz1 + x121 * dx2 * dy1 *dz2 + x122 * dx2 * dy1 * dz1 +
              x211 * dx1 * dy2 * dz2 + x212 * dx1 * dy2 * dz1 + x221 * dx1 * dy1 *dz2 + x222 * dx1 * dy1 * dz1);
    }`},ic=(e,t,n,r,i,a)=>{let s=e.dims,u=Xd(a,t.axes,s.length),l=Yd(s,r,i,t.axes),c=r.slice();r.length===0&&(c=s.map((b,T)=>b===0?1:l[T]/b),t.keepAspectRatioPolicy!=="stretch"&&(l=Zd(s,c,t)));let f=F("output",e.dataType,l.length),p=R("input",e.dataType,s.length),g=M.size(l),_=s.length===l.length&&s.every((b,T)=>b===l[T]),y=t.coordinateTransformMode==="tf_crop_and_resize",w=t.extrapolationValue,k=p.type.value,x=b=>`
      ${_?"":`
      ${jd(t.coordinateTransformMode,k)};
      ${(()=>{switch(t.mode){case"nearest":return`
              ${ec(p,s)};
              ${Kd(t.nearestMode,n,k)};
              ${Jd(p,f,s,l,c.length,u.length,y)};
              `;case"linear":return`
              ${Qd(f,s,l,c.length,u.length)};
              ${(()=>{if(s.length===2||s.length===4)return`${tc(p,f,s,y,w)}`;if(s.length===3||s.length===5)return`${rc(p,f,s,y,w)}`;throw Error("Linear mode only supports input dims 2, 3, 4 and 5 are supported in linear mode.")})()};
            `;case"cubic":return`
            ${(()=>{if(s.length===2||s.length===4)return`${nc(p,f,s,l,c,u,t.cubicCoeffA,y,t.extrapolationValue,t.excludeOutside)}`;throw Error("Cubic mode only supports input dims 2 and 4 are supported in linear mode.")})()};
            `;default:throw Error("Invalid resize mode")}})()};
      `}
      ${b.registerUniform("output_size","u32").registerUniform("scales","f32",c.length).registerUniform("roi","f32",u.length).declareVariables(p,f)}
      ${b.mainStart()}
        ${b.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
        ${_?"output[global_idx] = input[global_idx];":`
        let output_indices = ${f.offsetToIndices("global_idx")};
        var input_indices: ${p.type.indices};
        ${(()=>{switch(t.mode){case"nearest":return`input_indices = calculateInputIndicesFromOutputIndices(output_indices);
                if (checkInputIndices(input_indices)) {
                  output[global_idx] = ${p.getByIndices("input_indices")};
                } else {
                  output[global_idx] = ${t.extrapolationValue};
                }`;case"linear":return`output[global_idx] = ${s.length===2||s.length===4?"bilinearInterpolation":"trilinearInterpolation"}(output_indices);`;case"cubic":return"output[global_idx] = bicubicInterpolation(output_indices);";default:throw Error(`Unsupported resize mode: ${t.mode}`)}})()};
`}
      }`;return{name:"Resize",shaderCache:{hint:`${t.cacheKey}|${n}|${c.length>0?t.mode==="cubic"?c:c.length:""}|${i.length>0?i:""}|${u.length>0?u:""}|${_}|${t.mode==="nearest"?s.length:s}`,inputDependencies:["rank"]},getShaderSource:x,getRunData:()=>({outputs:[{dims:l,dataType:e.dataType}],dispatchGroup:{x:Math.ceil(g/64)},programUniforms:[{type:12,data:g},{type:1,data:c},{type:1,data:u},...X(s,l)]})}},ac=e=>{let t=e.customDataBuffer;return new Uint32Array(t.buffer,t.byteOffset,1)[0]},Ph=(e,t)=>{let n=[],r=[],i=[],a=ac(e);if(t.antialias!==0)throw Error("Only default value (0) for Antialias attribute is supported");Hd(e.inputs,t,a,n,r,i),e.compute(ic(e.inputs[0],t,a,n,r,i),{inputs:[0]})},Lh=e=>{let t=e.antialias,n=e.axes,r=e.coordinateTransformMode,i=e.cubicCoeffA,a=e.excludeOutside!==0,s=e.extrapolationValue,u=e.keepAspectRatioPolicy,l=e.mode,c=e.nearestMode===""?"simple":e.nearestMode;return fe({antialias:t,axes:n,coordinateTransformMode:r,cubicCoeffA:i,excludeOutside:a,extrapolationValue:s,keepAspectRatioPolicy:u,mode:l,nearestMode:c})}}),sc,oc,qh,p_=U(()=>{"use strict";J(),ne(),re(),sc=e=>{if(!e||e.length<3)throw new Error("layerNorm requires at least 3 inputs.");let t=e[0],n=e[1],r=e[2];if(t.dataType!==n.dataType||t.dataType!==r.dataType)throw new Error("All inputs must have the same data type");if(t.dims.length!==3&&t.dims.length!==2)throw new Error("Input must be 2D or 3D");if(n.dims.length!==3&&n.dims.length!==2)throw new Error("Skip must be 2D or 3D");let i=t.dims[t.dims.length-1],a=t.dims[t.dims.length-2];if(n.dims[n.dims.length-1]!==i)throw new Error("Skip must have the same hidden size as input");if(n.dims[n.dims.length-2]!==a)throw new Error("Skip must have the same sequence length as input");if(r.dims.length!==1)throw new Error("Gamma must be 1D");if(r.dims[r.dims.length-1]!==i)throw new Error("Gamma must have the same hidden size as input");if(e.length>3){let s=e[3];if(s.dims.length!==1)throw new Error("Beta must be 1D");if(s.dims[s.dims.length-1]!==i)throw new Error("Beta must have the same hidden size as input")}if(e.length>4){let s=e[4];if(s.dims.length!==1)throw new Error("Bias must be 1D");if(s.dims[s.dims.length-1]!==i)throw new Error("Bias must have the same hidden size as input")}},oc=(e,t,n,r)=>{let i=t.simplified,a=e[0].dims,s=M.size(a),u=a,l=s,c=a.slice(-1)[0],f=r?a.slice(0,-1).concat(1):[],p=!i&&e.length>3,g=e.length>4,_=r&&n>1,y=r&&n>2,w=n>3,k=64,x=ke(c),b=[{type:12,data:l},{type:12,data:x},{type:12,data:c},{type:1,data:t.epsilon}],T=E=>{let A=[{name:"output_size",type:"u32"},{name:"components",type:"u32"},{name:"hidden_size",type:"u32"},{name:"epsilon",type:"f32"}],z=[R("x",e[0].dataType,e[0].dims,x),R("skip",e[1].dataType,e[1].dims,x),R("gamma",e[2].dataType,e[2].dims,x)];p&&z.push(R("beta",e[3].dataType,e[3].dims,x)),g&&z.push(R("bias",e[4].dataType,e[4].dims,x)),z.push(F("output",e[0].dataType,u,x)),_&&z.push(F("mean_output",1,f)),y&&z.push(F("inv_std_output",1,f)),w&&z.push(F("input_skip_bias_sum",e[0].dataType,u,x));let v=Ee(e[0].dataType),D=Ee(1,x);return`

      ${E.registerUniforms(A).declareVariables(...z)}
      var<workgroup> sum_shared : array<${D}, ${k}>;
      var<workgroup> sum_squared_shared : array<${D}, ${k}>;

      ${E.mainStart([k,1,1])}
        let ix = local_id.x;
        let iy = global_id.x / ${k};

        let hidden_size_vectorized: u32 = uniforms.hidden_size / uniforms.components;
        var stride = hidden_size_vectorized / ${k};
        let offset = ix * stride + iy * hidden_size_vectorized;
        let offset1d = stride * ix;
        if (ix == ${k-1}) {
          stride = hidden_size_vectorized - stride * ix;
        }
        for (var i: u32 = 0; i < stride; i++) {
          let skip_value = skip[offset + i];
          let bias_value = ${g?"bias[offset1d + i]":v+"(0.0)"};
          let input_value = x[offset + i];
          let value = input_value + skip_value + bias_value;
          ${w?"input_skip_bias_sum[offset + i] = value;":""}
          output[offset + i] = value;
          let f32_value = ${Kt(v,x,"value")};
          sum_shared[ix] += f32_value;
          sum_squared_shared[ix] += f32_value * f32_value;
        }
        workgroupBarrier();

        var reduce_size : u32 = ${k};
        for (var curr_size = reduce_size >> 1;  curr_size > 0; curr_size = reduce_size >> 1) {
          reduce_size = curr_size + (reduce_size & 1);
          if (ix < curr_size) {
            sum_shared[ix] += sum_shared[ix + reduce_size];
            sum_squared_shared[ix] += sum_squared_shared[ix + reduce_size];
          }
          workgroupBarrier();
        }

        let sum = sum_shared[0];
        let square_sum = sum_squared_shared[0];
        let mean = ${bt("sum",x)} / f32(uniforms.hidden_size);
        let inv_std_dev = inverseSqrt(${bt("square_sum",x)} / f32(uniforms.hidden_size) ${i?"":"- mean * mean"} + uniforms.epsilon);
        ${_?"mean_output[global_idx] = mean;":""}
        ${y?"inv_std_output[global_idx] = inv_std_dev;":""}

        for (var i: u32 = 0; i < stride; i++) {
          output[offset + i] = (output[offset + i] ${i?"":`- ${v}(mean)`}) *
            ${v}(inv_std_dev) * gamma[offset1d + i]
            ${p?"+ beta[offset1d + i]":""};
        }
      }`},S=[{dims:u,dataType:e[0].dataType}];return n>1&&S.push({dims:f,dataType:1}),n>2&&S.push({dims:f,dataType:1}),n>3&&S.push({dims:a,dataType:e[0].dataType}),{name:"SkipLayerNormalization",shaderCache:{hint:`${x};${_};${y};${w}`,inputDependencies:e.map((E,A)=>"type")},getShaderSource:T,getRunData:()=>({outputs:S,dispatchGroup:{x:Math.ceil(l/c)},programUniforms:b})}},qh=(e,t)=>{sc(e.inputs);let n=[0];e.outputCount>1&&n.push(-3),e.outputCount>2&&n.push(-3),e.outputCount>3&&n.push(3),e.compute(oc(e.inputs,t,e.outputCount,!1),{outputs:n})}}),uc,fn,lc,Ni,dc,cc,Wh,Gh,f_=U(()=>{"use strict";J(),ne(),Se(),re(),uc=(e,t)=>{if(!e||e.length<1)throw new Error("too few inputs");if(t.axes.length!==0){if(t.axes.length!==t.starts.length||t.axes.length!==t.ends.length)throw new Error("axes, starts and ends must have the same length")}else if(t.starts.length!==t.ends.length)throw new Error("starts and ends must have the same length");e.slice(1).forEach((n,r)=>{if(e[r+1].dataType!==6&&e[r+1].dataType!==7)throw new Error(`Input ${r} must be an array of int32 or int64`)})},fn=(e,t)=>{let n=[];if(e.length>t)if(e[t].dataType===7)e[t].getBigInt64Array().forEach(r=>n.push(Number(r)));else if(e[t].dataType===6)e[t].getInt32Array().forEach(r=>n.push(Number(r)));else throw new Error(`Input ${t} must be an array of int32 or int64`);return n},lc=(e,t)=>{if(e.length>1){let n=fn(e,1),r=fn(e,2),i=fn(e,3);return i.length===0&&(i=[...Array(e[0].dims.length).keys()]),fe({starts:n,ends:r,axes:i})}else return t},Ni=(e,t,n,r,i)=>{let a=e;return e<0&&(a+=n[r[t]]),i[t]<0?Math.max(0,Math.min(a,n[r[t]]-1)):Math.max(0,Math.min(a,n[r[t]]))},dc=(e,t,n)=>`fn calculateInputIndices(output_indices: ${t.type.indices}) -> ${e.type.indices} {
          var input_indices: ${e.type.indices};
          var carry = 0u;
          for (var i = ${n.length-1}; i >= 0; i--) {
            let input_shape_i = ${j("uniforms.input_shape","i",n.length)};
            let steps_i = ${j("uniforms.steps","i",n.length)};
            let signs_i = ${j("uniforms.signs","i",n.length)};
            let starts_i = ${j("uniforms.starts","i",n.length)};
            var output_index = ${t.indicesGet("output_indices","i")};
            var input_index = output_index * steps_i + starts_i + carry;
            carry = input_index / input_shape_i;
            input_index = input_index % input_shape_i;
            if (signs_i < 0) {
              input_index = input_shape_i - input_index - 1u + starts_i;
            }
            ${e.indicesSet("input_indices","i","input_index")};
          }
          return input_indices;
      }`,cc=(e,t)=>{let n=e[0].dims,r=M.size(n),i=t.axes.length>0?M.normalizeAxes(t.axes,n.length):[...Array(n.length).keys()],a=fn(e,4);a.forEach(x=>x!==0||(()=>{throw new Error("step cannot be 0")})),a.length===0&&(a=Array(i.length).fill(1));let s=t.starts.map((x,b)=>Ni(x,b,n,i,a)),u=t.ends.map((x,b)=>Ni(x,b,n,i,a));if(i.length!==s.length||i.length!==u.length)throw new Error("start, ends and axes should have the same number of elements");if(i.length!==n.length)for(let x=0;x<n.length;++x)i.includes(x)||(s.splice(x,0,0),u.splice(x,0,n[x]),a.splice(x,0,1));let l=a.map(x=>Math.sign(x));a.forEach((x,b,T)=>{if(x<0){let S=(u[b]-s[b])/x,E=s[b],A=E+S*a[b];s[b]=A,u[b]=E,T[b]=-x}});let c=n.slice(0);i.forEach((x,b)=>{c[x]=Math.ceil((u[x]-s[x])/a[x])});let f={dims:c,dataType:e[0].dataType},p=F("output",e[0].dataType,c.length),g=R("input",e[0].dataType,e[0].dims.length),_=M.size(c),y=[{name:"outputSize",type:"u32"},{name:"starts",type:"u32",length:s.length},{name:"signs",type:"i32",length:l.length},{name:"steps",type:"u32",length:a.length}],w=[{type:12,data:_},{type:12,data:s},{type:6,data:l},{type:12,data:a},...X(e[0].dims,c)],k=x=>`
      ${x.registerUniforms(y).declareVariables(g,p)}
        ${dc(g,p,n)}
        ${x.mainStart()}
          ${x.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.outputSize")}
          let output_indices = ${p.offsetToIndices("global_idx")};
          let input_indices = calculateInputIndices(output_indices);
          ${p.setByOffset("global_idx",g.getByIndices("input_indices"))}
      }`;return{name:"Slice",shaderCache:{hint:`${l.length}_${s.length}_${a.length}`,inputDependencies:["rank"]},getShaderSource:k,getRunData:()=>({outputs:[f],dispatchGroup:{x:Math.ceil(r/64)},programUniforms:w})}},Wh=(e,t)=>{uc(e.inputs,t);let n=lc(e.inputs,t);e.compute(cc(e.inputs,n),{inputs:[0]})},Gh=e=>{let t=e.starts,n=e.ends,r=e.axes;return fe({starts:t,ends:n,axes:r})}}),pc,fc,Fh,Vh,h_=U(()=>{"use strict";J(),ne(),Se(),wt(),re(),pc=e=>{if(!e||e.length!==1)throw new Error("Softmax op requires 1 input.")},fc=(e,t)=>{let n=e.inputs[0],r=n.dims,i=M.size(r),a=r.length,s=M.normalizeAxis(t.axis,a),u=s<r.length-1,l,c=[];u?(c=Array.from({length:a},(z,v)=>v),c[s]=a-1,c[a-1]=s,l=e.compute(De(n,c),{inputs:[n],outputs:[-1]})[0]):l=n;let f=l.dims,p=f[a-1],g=i/p,_=ke(p),y=p/_,w=64;g===1&&(w=256);let k=(z,v)=>v===4?`max(max(${z}.x, ${z}.y), max(${z}.z, ${z}.w))`:v===2?`max(${z}.x, ${z}.y)`:v===3?`max(max(${z}.x, ${z}.y), ${z}.z)`:z,x=R("x",l.dataType,l.dims,_),b=F("result",l.dataType,l.dims,_),T=x.type.value,S=Ee(l.dataType)==="f32"?`var threadMax = ${T}(-3.4028234663852886e+38f);`:`var threadMax = ${T}(-65504.0h);`,E=z=>`
      var<workgroup> rowMaxShared : ${T};
      var<workgroup> rowSumShared : ${T};
      var<workgroup> threadShared : array<${T}, ${w}>;

      fn getValue(row: i32, col: i32, row_stride: i32) -> ${T} {
        let index = row * row_stride + col;
        return x[index];
      }

      fn setValue(row: i32, col: i32, row_stride: i32, value: ${T}) {
        let index = row * row_stride + col;
        result[index] = value;
      }
      ${z.registerUniform("packedCols","i32").declareVariables(x,b)}
      ${z.mainStart(w)}
        let gindex = i32(global_idx);
        let lindex = i32(local_idx);
        const wg = ${w};
        let row = gindex / wg;
        let cols = uniforms.packedCols;
        let row_stride : i32 = uniforms.packedCols;

        // find the rows max
        ${S}
        for (var col = lindex; col < cols; col += wg) {
          let value = getValue(row, col, row_stride);
          threadMax = max(threadMax, value);
        }
        if (lindex < cols) {
          threadShared[lindex] = threadMax;
        }
        workgroupBarrier();

        var reduceSize = min(cols, wg);
        for (var currSize = reduceSize >> 1;  currSize > 0; currSize = reduceSize >> 1) {
          reduceSize = currSize + (reduceSize & 1);
          if (lindex < currSize) {
            threadShared[lindex] = max(threadShared[lindex], threadShared[lindex + reduceSize]);
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowMaxShared = ${T}(${k("threadShared[0]",_)});
        }
        workgroupBarrier();

        // find the rows sum
        var threadSum = ${T}(0.0);
        for (var col = lindex; col < cols; col += wg) {
          let subExp = exp(getValue(row, col, row_stride) - rowMaxShared);
          threadSum += subExp;
        }
        threadShared[lindex] = threadSum;
        workgroupBarrier();

        for (var currSize = wg >> 1;  currSize > 0; currSize = currSize >> 1) {
          if (lindex < currSize) {
            threadShared[lindex] = threadShared[lindex] + threadShared[lindex + currSize];
          }
          workgroupBarrier();
        }
        if (lindex == 0) {
          rowSumShared = ${T}(${bt("threadShared[0]",_)});
        }
        workgroupBarrier();

        // calculate final value for each element in the row
        for (var col = lindex; col < cols; col += wg) {
          var value = exp(getValue(row, col, row_stride) - rowMaxShared) / rowSumShared;
          // max operation protects against NaN since all values should be >=0
          value = max(value, ${T}(0.0));
          setValue(row, col, row_stride, value);
        }
      }`,A=e.compute({name:"Softmax",shaderCache:{hint:`${_};${w}`,inputDependencies:["type"]},getRunData:()=>({outputs:[{dims:f,dataType:l.dataType}],dispatchGroup:{x:g},programUniforms:[{type:6,data:y}]}),getShaderSource:E},{inputs:[l],outputs:[u?-1:0]})[0];u&&e.compute(De(A,c),{inputs:[A]})},Fh=(e,t)=>{pc(e.inputs),fc(e,t)},Vh=e=>fe({axis:e.axis})}),Di,hc,mc,gc,Hh,m_=U(()=>{"use strict";J(),ne(),re(),Di=e=>Array.from(e.getBigInt64Array(),Number),hc=e=>{if(!e||e.length!==2)throw new Error("Tile requires 2 inputs.");if(e[0].dataType!==1&&e[0].dataType!==10&&e[0].dataType!==6&&e[0].dataType!==12)throw new Error("Tile only support float, float16, int32, and uint32 data types");if(e[1].dataType!==7)throw new Error("Tile `repeats` input should be of int64 data type");if(e[1].dims.length!==1)throw new Error("Tile `repeats` input should be 1-D");if(Di(e[1]).length!==e[0].dims.length)throw new Error("Tile `repeats` input should have same number of elements as rank of input data tensor")},mc=(e,t)=>{let n=[];for(let r=0;r<e.length;++r)n.push(e[r]*t[r]);return n},gc=(e,t)=>{let n=e[0].dims,r=t??Di(e[1]),i=mc(n,r),a=M.size(i),s=e[0].dataType,u=R("input",s,n.length),l=F("output",s,i.length),c=f=>`
      const inputShape = ${u.indices(...n)};
      ${f.registerUniform("output_size","u32").declareVariables(u,l)}
      ${f.mainStart()}
      ${f.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.output_size")}
      let output_indices = ${l.offsetToIndices("global_idx")};
      var input_indices: ${u.type.indices};
      for (var i = 0; i < ${n.length}; i++) {
        let input_dim_i = ${u.indicesGet("uniforms.input_shape","i")};
        let input_dim_value = ${l.indicesGet("output_indices","i")}  % input_dim_i;

        ${u.indicesSet("input_indices","i","input_dim_value")}
      }
      ${l.setByOffset("global_idx",u.getByIndices("input_indices"))}
    }`;return{name:"Tile",shaderCache:{hint:`${r}`,inputDependencies:["rank"]},getRunData:()=>({outputs:[{dims:i,dataType:e[0].dataType}],dispatchGroup:{x:Math.ceil(a/64)},programUniforms:[{type:12,data:a},...X(e[0].dims,i)]}),getShaderSource:c}},Hh=e=>{hc(e.inputs),e.compute(gc(e.inputs),{inputs:[0]})}}),yc,_c,jh,g_=U(()=>{"use strict";J(),ne(),re(),yc=(e,t,n,r,i)=>{let a=F("output_data",i,n.length,4),s=R("a_data",t[1].dataType,t[1].dims.length,4),u=R("b_data",t[2].dataType,t[2].dims.length,4),l=R("c_data",t[0].dataType,t[0].dims.length,4),c,f=(p,g,_)=>`select(${g}, ${p}, ${_})`;if(!r)c=a.setByOffset("global_idx",f(s.getByOffset("global_idx"),u.getByOffset("global_idx"),l.getByOffset("global_idx")));else{let p=(g,_,y="")=>{let w=`a_data[index_a${_}][component_a${_}]`,k=`b_data[index_b${_}][component_b${_}]`,x=`bool(c_data[index_c${_}] & (0xffu << (component_c${_} * 8)))`;return`
            let output_indices${_} = ${a.offsetToIndices(`global_idx * 4u + ${_}u`)};
            let offset_a${_} = ${s.broadcastedIndicesToOffset(`output_indices${_}`,a)};
            let offset_b${_} = ${u.broadcastedIndicesToOffset(`output_indices${_}`,a)};
            let offset_c${_} = ${l.broadcastedIndicesToOffset(`output_indices${_}`,a)};
            let index_a${_} = offset_a${_} / 4u;
            let index_b${_} = offset_b${_} / 4u;
            let index_c${_} = offset_c${_} / 4u;
            let component_a${_} = offset_a${_} % 4u;
            let component_b${_} = offset_b${_} % 4u;
            let component_c${_} = offset_c${_} % 4u;
            ${g}[${_}] = ${y}(${f(w,k,x)});
          `};i===9?c=`
            var data = vec4<u32>(0);
            ${p("data",0,"u32")}
            ${p("data",1,"u32")}
            ${p("data",2,"u32")}
            ${p("data",3,"u32")}
            output_data[global_idx] = dot(vec4<u32>(0x1, 0x100, 0x10000, 0x1000000), vec4<u32>(data));`:c=`
            ${p("output_data[global_idx]",0)}
            ${p("output_data[global_idx]",1)}
            ${p("output_data[global_idx]",2)}
            ${p("output_data[global_idx]",3)}
          `}return`
        ${e.registerUniform("vec_size","u32").declareVariables(l,s,u,a)}
        ${e.mainStart()}
        ${e.guardAgainstOutOfBoundsWorkgroupSizes("uniforms.vec_size")}
        ${c}
      }`},_c=e=>{let t=e[1].dims,n=e[2].dims,r=e[0].dims,i=e[1].dataType,a=!(M.areEqual(t,n)&&M.areEqual(n,r)),s=t,u=M.size(t);if(a){let c=Xt.calcShape(Xt.calcShape(t,n,!1),r,!1);if(!c)throw new Error("Can't perform where op on the given tensors");s=c,u=M.size(s)}let l=Math.ceil(u/4);return{name:"Where",shaderCache:{inputDependencies:["rank","rank","rank"]},getShaderSource:c=>yc(c,e,s,a,i),getRunData:()=>({outputs:[{dims:s,dataType:i}],dispatchGroup:{x:Math.ceil(u/64/4)},programUniforms:[{type:12,data:l},...X(r,t,n,s)]})}},jh=e=>{e.compute(_c(e.inputs))}}),Kh,y_=U(()=>{"use strict";Cy(),_a(),zy(),Oy(),My(),Ry(),By(),Ly(),Wy(),Gy(),Fy(),Vy(),Hy(),jy(),Ky(),Xy(),Yy(),Zy(),Qy(),Jy(),e_(),t_(),n_(),r_(),i_(),a_(),fh(),s_(),o_(),u_(),l_(),d_(),ya(),c_(),_h(),p_(),f_(),h_(),gh(),m_(),wt(),ba(),g_(),Kh=new Map([["Abs",[Dp]],["Acos",[Up]],["Acosh",[Pp]],["Add",[$f]],["ArgMax",[Mp,ji]],["ArgMin",[Op,ji]],["Asin",[Lp]],["Asinh",[qp]],["Atan",[Wp]],["Atanh",[Gp]],["Attention",[Rp]],["AveragePool",[Ih,Th]],["BatchNormalization",[Bp]],["BiasAdd",[Np]],["BiasSplitGelu",[wf]],["Cast",[Vp,Fp]],["Ceil",[jp]],["Clip",[Hp]],["Concat",[zf,Of]],["Conv",[Ji,Qi]],["ConvTranspose",[Wf,qf]],["Cos",[Kp]],["Cosh",[Xp]],["CumSum",[Gf,Ff]],["DepthToSpace",[Vf,Hf]],["DequantizeLinear",[Rh,Bh]],["DFT",[jf,Kf]],["Div",[xf]],["Einsum",[Xf,Yf]],["Elu",[Yp,yn]],["Equal",[vf]],["Erf",[Zp]],["Exp",[Qp]],["Expand",[Zf]],["FastGelu",[Qf]],["Floor",[Jp]],["FusedConv",[Ji,Qi]],["Gather",[eh,Jf]],["GatherElements",[sh,ah]],["GatherBlockQuantized",[rh,ih]],["GatherND",[th,nh]],["Gelu",[ef]],["Gemm",[uh,oh]],["GlobalAveragePool",[Ah,Eh]],["GlobalMaxPool",[Mh,Oh]],["Greater",[If]],["GreaterOrEqual",[Af]],["GridSample",[lh,dh]],["GroupQueryAttention",[bh]],["HardSigmoid",[lf,uf]],["HardSwish",[df]],["InstanceNormalization",[wh]],["LayerNormalization",[$h]],["LeakyRelu",[tf,yn]],["Less",[Ef]],["LessOrEqual",[Cf]],["Log",[_f]],["MatMul",[xh]],["MatMulNBits",[vh,kh]],["MaxPool",[Ch,zh]],["Mul",[kf]],["MultiHeadAttention",[ph,ch]],["Neg",[rf]],["Not",[nf]],["Pad",[Sh]],["Pow",[Sf]],["QuickGelu",[bf,yn]],["Range",[Nh]],["Reciprocal",[af]],["ReduceMin",[Ip]],["ReduceMean",[xp]],["ReduceMax",[Tp]],["ReduceSum",[Ap]],["ReduceProd",[Ep]],["ReduceL1",[vp]],["ReduceL2",[kp]],["ReduceLogSum",[zp]],["ReduceLogSumExp",[Sp]],["ReduceSumSquare",[Cp]],["Relu",[sf]],["Resize",[Ph,Lh]],["RotaryEmbedding",[yh]],["ScatterND",[Uh,Dh]],["Sigmoid",[of]],["Sin",[cf]],["Sinh",[pf]],["Slice",[Wh,Gh]],["SkipLayerNormalization",[qh]],["Split",[hh,mh]],["Sqrt",[ff]],["Softmax",[Fh,Vh]],["Sub",[Tf]],["Tan",[hf]],["Tanh",[mf]],["ThresholdedRelu",[yf,yn]],["Tile",[Hh]],["Transpose",[dp,cp]],["Where",[jh]]])}),Xh,__=U(()=>{"use strict";qe(),ot(),re(),Xh=class{constructor(e){this.backend=e,this.repo=new Map,this.attributesBound=!1}getArtifact(e){return this.repo.get(e)}setArtifact(e,t){this.repo.set(e,t)}run(e,t,n,r,i){et(e.programInfo.name);let a=this.backend.device,s=this.backend.getComputePassEncoder();this.backend.writeTimestamp(this.backend.pendingDispatchNumber*2);let u=[];for(let c of t)u.push({binding:u.length,resource:{buffer:c.buffer}});for(let c of n)u.push({binding:u.length,resource:{buffer:c.buffer}});i&&u.push({binding:u.length,resource:i});let l=a.createBindGroup({layout:e.computePipeline.getBindGroupLayout(0),entries:u,label:e.programInfo.name});if(this.backend.sessionStatus==="capturing"){let c={kernelId:this.backend.currentKernelId,computePipeline:e.computePipeline,bindGroup:l,dispatchGroup:r};this.backend.capturedCommandList.get(this.backend.currentSessionId).push(c)}s.setPipeline(e.computePipeline),s.setBindGroup(0,l),s.dispatchWorkgroups(...r),this.backend.writeTimestamp(this.backend.pendingDispatchNumber*2+1),this.backend.pendingDispatchNumber++,(this.backend.pendingDispatchNumber>=this.backend.maxDispatchNumber||this.backend.queryType==="at-passes")&&this.backend.endComputePass(),this.backend.pendingDispatchNumber>=this.backend.maxDispatchNumber&&this.backend.flush(),Xe(e.programInfo.name)}dispose(){}build(e,t){et(e.name);let n=this.backend.device,r=[];[{feature:"shader-f16",extension:"f16"},{feature:"subgroups",extension:"subgroups"}].forEach(c=>{n.features.has(c.feature)&&r.push(`enable ${c.extension};`)});let i=lp(t,this.backend.device.limits),a=e.getShaderSource(i),s=`${r.join(`
`)}
${i.additionalImplementations}
${a}`,u=n.createShaderModule({code:s,label:e.name});de("verbose",()=>`[WebGPU] ${e.name} shader code: ${s}`);let l=n.createComputePipeline({compute:{module:u,entryPoint:"main"},layout:"auto",label:e.name});return Xe(e.name),{programInfo:e,computePipeline:l,uniformVariablesInfo:i.variablesInfo}}normalizeDispatchGroupSize(e){let t=typeof e=="number"?e:e.x,n=typeof e=="number"?1:e.y||1,r=typeof e=="number"?1:e.z||1,i=this.backend.device.limits.maxComputeWorkgroupsPerDimension;if(t<=i&&n<=i&&r<=i)return[t,n,r];let a=t*n*r,s=Math.ceil(Math.sqrt(a));if(s>i){if(s=Math.ceil(Math.cbrt(a)),s>i)throw new Error("Total dispatch size exceeds WebGPU maximum.");return[s,s,s]}else return[s,s,1]}}}),Yh={};Zt(Yh,{WebGpuBackend:()=>Zh});var bc,wc,$c,Zh,b_=U(()=>{"use strict";qe(),J(),ot(),ip(),Ey(),y_(),__(),bc=(e,t)=>{if(t.length!==e.length)throw new Error(`inputDependencies length ${t.length} is not equal to inputTensors length ${e.length}.`);let n=[];for(let r=0;r<e.length;++r){let i=e[r].dataType;switch(t[r]){case"none":{n.push("");break}case"type":{n.push(`${i}`);break}case"rank":{let a=e[r].dims.length;n.push(`${i};${a}`);break}case"dims":{let a=e[r].dims.join(",");n.push(`${i};${a}`);break}default:throw new Error(`unsupported input dependency: ${t[r]}`)}}return n.join("|")},wc=(e,t,n)=>{let r=e.name;return e.shaderCache?.hint&&(r+="["+e.shaderCache.hint+"]"),r+=":"+n+`:${bc(t,e.shaderCache?.inputDependencies??new Array(t.length).fill("dims"))}`,r},$c=class{constructor(e){e&&(this.architecture=e.architecture,this.vendor=e.vendor)}isArchitecture(e){return this.architecture===e}isVendor(e){return this.vendor===e}},Zh=class{constructor(){this.currentSessionId=null,this.currentKernelId=null,this.commandEncoder=null,this.computePassEncoder=null,this.maxDispatchNumber=16,this.pendingDispatchNumber=0,this.pendingKernels=[],this.pendingQueries=new Map,this.sessionStatus="default",this.capturedCommandList=new Map,this.capturedPendingKernels=new Map,this.sessionExternalDataMapping=new Map}get currentKernelCustomData(){if(this.currentKernelId===null)throw new Error("currentKernelCustomData(): currentKernelId is null. (should not happen)");let e=this.kernelCustomData.get(this.currentKernelId);return e||(e={},this.kernelCustomData.set(this.currentKernelId,e)),e}async initialize(e,t){this.env=e;let n=[],r={requiredLimits:{maxComputeWorkgroupStorageSize:t.limits.maxComputeWorkgroupStorageSize,maxComputeWorkgroupsPerDimension:t.limits.maxComputeWorkgroupsPerDimension,maxStorageBufferBindingSize:t.limits.maxStorageBufferBindingSize,maxBufferSize:t.limits.maxBufferSize,maxComputeInvocationsPerWorkgroup:t.limits.maxComputeInvocationsPerWorkgroup,maxComputeWorkgroupSizeX:t.limits.maxComputeWorkgroupSizeX,maxComputeWorkgroupSizeY:t.limits.maxComputeWorkgroupSizeY,maxComputeWorkgroupSizeZ:t.limits.maxComputeWorkgroupSizeZ},requiredFeatures:n},i=u=>t.features.has(u)&&n.push(u)&&!0;i("chromium-experimental-timestamp-query-inside-passes")||i("timestamp-query"),i("shader-f16"),i("subgroups"),this.device=await t.requestDevice(r);let a=t,s=t.info??(typeof a.requestAdapterInfo=="function"?await a.requestAdapterInfo():void 0);this.adapterInfo=new $c(s),this.gpuDataManager=op(this),this.programManager=new Xh(this),this.kernels=new Map,this.kernelPersistentData=new Map,this.kernelCustomData=new Map,fa(e.logLevel,!!e.debug),this.device.onuncapturederror=u=>{u.error instanceof GPUValidationError&&console.error(`An uncaught WebGPU validation error was raised: ${u.error.message}`)},Object.defineProperty(this.env.webgpu,"device",{value:this.device,writable:!1,enumerable:!0,configurable:!0}),Object.defineProperty(this.env.webgpu,"adapter",{value:t,writable:!1,enumerable:!0,configurable:!1}),this.setQueryType()}dispose(){typeof this.querySet<"u"&&this.querySet.destroy(),this.gpuDataManager.dispose(),this.device&&this.env?.webgpu&&this.device.lost.then(()=>{delete this.env.webgpu.device})}getCommandEncoder(){return this.commandEncoder||(this.commandEncoder=this.device.createCommandEncoder()),this.commandEncoder}getComputePassEncoder(){if(!this.computePassEncoder){let e=this.getCommandEncoder(),t={};this.queryType==="at-passes"&&(t.timestampWrites={querySet:this.querySet,beginningOfPassWriteIndex:this.pendingDispatchNumber*2,endOfPassWriteIndex:this.pendingDispatchNumber*2+1}),this.computePassEncoder=e.beginComputePass(t)}return this.computePassEncoder}endComputePass(){this.computePassEncoder&&(this.computePassEncoder.end(),this.computePassEncoder=null)}flush(){if(!this.commandEncoder)return;et(),this.endComputePass();let e;this.queryType!=="none"&&(this.commandEncoder.resolveQuerySet(this.querySet,0,this.pendingDispatchNumber*2,this.queryResolveBuffer,0),e=this.device.createBuffer({size:this.pendingDispatchNumber*2*8,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pendingQueries.set(e,this.pendingKernels),this.pendingKernels=[],this.commandEncoder.copyBufferToBuffer(this.queryResolveBuffer,0,e,0,this.pendingDispatchNumber*2*8)),this.device.queue.submit([this.commandEncoder.finish()]),this.gpuDataManager.refreshPendingBuffers(),this.commandEncoder=null,this.pendingDispatchNumber=0,this.queryType!=="none"&&e.mapAsync(GPUMapMode.READ).then(()=>{let t=new BigUint64Array(e.getMappedRange()),n=this.pendingQueries.get(e);for(let r=0;r<t.length/2;r++){let i=n[r],a=i.kernelId,s=this.kernels.get(a),u=s.kernelType,l=s.kernelName,c=i.programName,f=i.inputTensorViews,p=i.outputTensorViews,g=t[r*2],_=t[r*2+1];typeof this.queryTimeBase>"u"&&(this.queryTimeBase=g);let y=Number(g-this.queryTimeBase),w=Number(_-this.queryTimeBase);if(!Number.isSafeInteger(y)||!Number.isSafeInteger(w))throw new RangeError("incorrect timestamp range");if(this.env.webgpu.profiling?.ondata)this.env.webgpu.profiling.ondata({version:1,inputsMetadata:f.map(k=>({dims:k.dims,dataType:st(k.dataType)})),outputsMetadata:p.map(k=>({dims:k.dims,dataType:st(k.dataType)})),kernelId:a,kernelType:u,kernelName:l,programName:c,startTime:y,endTime:w});else{let k="";f.forEach((b,T)=>{k+=`input[${T}]: [${b.dims}] | ${st(b.dataType)}, `});let x="";p.forEach((b,T)=>{x+=`output[${T}]: [${b.dims}] | ${st(b.dataType)}, `}),console.log(`[profiling] kernel "${a}|${u}|${l}|${c}" ${k}${x}start time: ${y} ns, execution time: ${w-y} ns`)}Jn("GPU",`${c}::${g}::${_}`)}e.unmap(),this.pendingQueries.delete(e)}),Xe()}run(e,t,n,r,i,a){et(e.name);let s=[];for(let b=0;b<t.length;++b){let T=t[b].data;if(T===0)continue;let S=this.gpuDataManager.get(T);if(!S)throw new Error(`no GPU data for input: ${T}`);s.push(S)}let{outputs:u,dispatchGroup:l,programUniforms:c}=e.getRunData(t),f=n.length===0?u.map((b,T)=>T):n;if(f.length!==u.length)throw new Error(`Output size ${f.length} must be equal to ${u.length}.`);let p=[],g=[];for(let b=0;b<u.length;++b){if(!Number.isInteger(f[b])||f[b]<-3||f[b]>=a)throw new Error(`Invalid output index: ${f[b]}`);if(f[b]===-3)continue;let T=f[b]===-1,S=f[b]===-2,E=T||S?i(u[b].dataType,u[b].dims):r(f[b],u[b].dataType,u[b].dims);if(p.push(E),E.data===0)continue;let A=this.gpuDataManager.get(E.data);if(!A)throw new Error(`no GPU data for output: ${E.data}`);if(T&&this.temporaryData.push(A),S){let z=this.kernelPersistentData.get(this.currentKernelId);z||(z=[],this.kernelPersistentData.set(this.currentKernelId,z)),z.push(A)}g.push(A)}if(s.length!==t.length||g.length!==p.length){if(g.length===0)return Xe(e.name),p;throw new Error(`Program ${e.name} has zero-sized tensor(s) in inputs or outputs. This is not supported now.`)}let _;if(c){let b=0,T=[];c.forEach(z=>{let v=typeof z.data=="number"?[z.data]:z.data;if(v.length===0)return;let D=z.type===10?2:4,q,Y;z.type===10?(Y=v.length>4?16:v.length>2?8:v.length*D,q=v.length>4?16:D*v.length):(Y=v.length<=2?v.length*D:16,q=16),b=Math.ceil(b/Y)*Y,T.push(b);let W=z.type===10?8:4;b+=v.length>4?Math.ceil(v.length/W)*q:v.length*D});let S=16;b=Math.ceil(b/S)*S;let E=new ArrayBuffer(b);c.forEach((z,v)=>{let D=T[v],q=typeof z.data=="number"?[z.data]:z.data;if(z.type===6)new Int32Array(E,D,q.length).set(q);else if(z.type===12)new Uint32Array(E,D,q.length).set(q);else if(z.type===10)new Uint16Array(E,D,q.length).set(q);else if(z.type===1)new Float32Array(E,D,q.length).set(q);else throw new Error(`Unsupported uniform type: ${st(z.type)}`)});let A=this.gpuDataManager.create(b,GPUBufferUsage.COPY_DST|GPUBufferUsage.UNIFORM);this.device.queue.writeBuffer(A.buffer,0,E,0,b),this.gpuDataManager.release(A.id),_={offset:0,size:b,buffer:A.buffer}}let y=this.programManager.normalizeDispatchGroupSize(l),w=y[1]===1&&y[2]===1,k=wc(e,t,w),x=this.programManager.getArtifact(k);if(x||(x=this.programManager.build(e,y),this.programManager.setArtifact(k,x),de("info",()=>`[artifact] key: ${k}, programName: ${e.name}`)),c&&x.uniformVariablesInfo){if(c.length!==x.uniformVariablesInfo.length)throw new Error(`Uniform variables count mismatch: expect ${x.uniformVariablesInfo.length}, got ${c.length} in program "${x.programInfo.name}".`);for(let b=0;b<c.length;b++){let T=c[b],S=T.type,E=typeof T.data=="number"?1:T.data.length,[A,z]=x.uniformVariablesInfo[b];if(S!==A||E!==z)throw new Error(`Uniform variable ${b} mismatch: expect type ${A} with size ${z}, got type ${S} with size ${E} in program "${x.programInfo.name}".`)}}if(de("info",()=>`[ProgramManager] run "${e.name}" (key=${k}) with ${y[0]}x${y[1]}x${y[2]}`),this.queryType!=="none"||this.sessionStatus==="capturing"){let b={kernelId:this.currentKernelId,programName:x.programInfo.name,inputTensorViews:t,outputTensorViews:p};this.pendingKernels.push(b),this.sessionStatus==="capturing"&&this.capturedPendingKernels.get(this.currentSessionId).push(b)}return this.programManager.run(x,s,g,y,_),Xe(e.name),p}upload(e,t){this.gpuDataManager.upload(e,t)}memcpy(e,t){this.gpuDataManager.memcpy(e,t)}async download(e,t){await this.gpuDataManager.download(e,t)}alloc(e){return this.gpuDataManager.create(e).id}free(e){return this.gpuDataManager.release(e)}createKernel(e,t,n,r){let i=Kh.get(e);if(!i)throw new Error(`kernel not implemented: ${e}`);let a={kernelType:e,kernelName:r,kernelEntry:i[0],attributes:[i[1],n]};this.kernels.set(t,a)}releaseKernel(e){let t=this.kernelPersistentData.get(e);if(t){for(let n of t)this.gpuDataManager.release(n.id);this.kernelPersistentData.delete(e)}this.kernelCustomData.delete(e),this.kernels.delete(e)}computeKernel(e,t,n){let r=this.kernels.get(e);if(!r)throw new Error(`kernel not created: ${e}`);let i=r.kernelType,a=r.kernelName,s=r.kernelEntry,u=r.attributes;if(this.currentKernelId!==null)throw new Error(`kernel "[${i}] ${a}" is not allowed to be called recursively`);this.currentKernelId=e,u[0]&&(u[1]=u[0](u[1]),u[0]=void 0),de("info",()=>`[WebGPU] Start to run kernel "[${i}] ${a}"...`);let l=this.env.debug;this.temporaryData=[];try{return l&&this.device.pushErrorScope("validation"),s(t,u[1]),0}catch(c){return n.push(Promise.resolve(`[WebGPU] Kernel "[${i}] ${a}" failed. ${c}`)),1}finally{l&&n.push(this.device.popErrorScope().then(c=>c?`GPU validation error for kernel "[${i}] ${a}": ${c.message}`:null));for(let c of this.temporaryData)this.gpuDataManager.release(c.id);this.temporaryData=[],this.currentKernelId=null}}registerBuffer(e,t,n,r){let i=this.sessionExternalDataMapping.get(e);i||(i=new Map,this.sessionExternalDataMapping.set(e,i));let a=i.get(t),s=this.gpuDataManager.registerExternalBuffer(n,r,a);return i.set(t,[s,n]),s}unregisterBuffers(e){let t=this.sessionExternalDataMapping.get(e);t&&(t.forEach(n=>this.gpuDataManager.unregisterExternalBuffer(n[0])),this.sessionExternalDataMapping.delete(e))}getBuffer(e){let t=this.gpuDataManager.get(e);if(!t)throw new Error(`no GPU data for buffer: ${e}`);return t.buffer}createDownloader(e,t,n){return async()=>{let r=await Fi(this,e,t);return ha(r.buffer,n)}}writeTimestamp(e){this.queryType==="inside-passes"&&this.computePassEncoder.writeTimestamp(this.querySet,e)}setQueryType(){this.queryType="none",(this.env.webgpu.profiling?.mode==="default"||(typeof this.env.trace>"u"?this.env.wasm.trace:this.env.trace))&&(this.device.features.has("chromium-experimental-timestamp-query-inside-passes")?this.queryType="inside-passes":this.device.features.has("timestamp-query")&&(this.queryType="at-passes"),this.queryType!=="none"&&typeof this.querySet>"u"&&(this.querySet=this.device.createQuerySet({type:"timestamp",count:this.maxDispatchNumber*2}),this.queryResolveBuffer=this.device.createBuffer({size:this.maxDispatchNumber*2*8,usage:GPUBufferUsage.COPY_SRC|GPUBufferUsage.QUERY_RESOLVE})))}captureBegin(){de("info","captureBegin"),this.capturedCommandList.get(this.currentSessionId)||this.capturedCommandList.set(this.currentSessionId,[]),this.capturedPendingKernels.get(this.currentSessionId)||this.capturedPendingKernels.set(this.currentSessionId,[]),this.flush(),this.sessionStatus="capturing"}captureEnd(){de("info","captureEnd"),this.flush(),this.sessionStatus="default"}replay(){de("info","replay"),this.sessionStatus="replaying";let e=this.capturedCommandList.get(this.currentSessionId),t=this.capturedPendingKernels.get(this.currentSessionId),n=e.length;this.pendingKernels=[];for(let r=0;r<n;r++){let i=this.getComputePassEncoder(),a=e[r];this.writeTimestamp(this.pendingDispatchNumber*2),i.setPipeline(a.computePipeline),i.setBindGroup(0,a.bindGroup),i.dispatchWorkgroups(...a.dispatchGroup),this.writeTimestamp(this.pendingDispatchNumber*2+1),this.pendingDispatchNumber++,this.queryType!=="none"&&this.pendingKernels.push(t[r]),(this.pendingDispatchNumber>=this.maxDispatchNumber||this.queryType==="at-passes")&&this.endComputePass(),this.pendingDispatchNumber>=this.maxDispatchNumber&&this.flush()}this.flush(),this.sessionStatus="default"}onCreateSession(){this.gpuDataManager.onCreateSession()}onReleaseSession(e){this.unregisterBuffers(e),this.capturedCommandList.has(e)&&this.capturedCommandList.delete(e),this.capturedPendingKernels.has(e)&&this.capturedPendingKernels.delete(e),this.gpuDataManager.onReleaseSession(e)}onRunStart(e){this.currentSessionId=e,this.setQueryType()}}}),Qh={};Zt(Qh,{init:()=>Jh});var Kn,xc,Jh,w_=U(()=>{"use strict";J(),ot(),ne(),Iy(),Kn=class em{constructor(t,n,r,i){this.module=t,this.dataType=n,this.data=r,this.dims=i}getFloat32Array(){if(this.dataType!==1)throw new Error("Invalid data type");let t=M.size(this.dims);return t===0?new Float32Array:new Float32Array(this.module.HEAP8.buffer,this.data,t)}getBigInt64Array(){if(this.dataType!==7)throw new Error("Invalid data type");let t=M.size(this.dims);return t===0?new BigInt64Array:new BigInt64Array(this.module.HEAP8.buffer,this.data,t)}getInt32Array(){if(this.dataType!==6)throw new Error("Invalid data type");let t=M.size(this.dims);return t===0?new Int32Array:new Int32Array(this.module.HEAP8.buffer,this.data,t)}getUint16Array(){if(this.dataType!==10&&this.dataType!==4)throw new Error("Invalid data type");let t=M.size(this.dims);return t===0?new Uint16Array:new Uint16Array(this.module.HEAP8.buffer,this.data,t)}reshape(t){if(M.size(t)!==M.size(this.dims))throw new Error("Invalid new shape");return new em(this.module,this.dataType,this.data,t)}},xc=class{constructor(e,t,n){this.module=e,this.backend=t,this.customDataOffset=0,this.customDataSize=0,this.adapterInfo=t.adapterInfo;let r=e.PTR_SIZE,i=n/e.PTR_SIZE,a=r===4?"i32":"i64";this.opKernelContext=Number(e.getValue(r*i++,a));let s=Number(e.getValue(r*i++,a));this.outputCount=Number(e.getValue(r*i++,a)),this.customDataOffset=Number(e.getValue(r*i++,"*")),this.customDataSize=Number(e.getValue(r*i++,a));let u=[];for(let l=0;l<s;l++){let c=Number(e.getValue(r*i++,a)),f=Number(e.getValue(r*i++,"*")),p=Number(e.getValue(r*i++,a)),g=[];for(let _=0;_<p;_++)g.push(Number(e.getValue(r*i++,a)));u.push(new Kn(e,c,f,g))}this.inputs=u}get kernelCustomData(){return this.backend.currentKernelCustomData}get customDataBuffer(){return this.module.HEAPU8.subarray(this.customDataOffset,this.customDataOffset+this.customDataSize)}compute(e,t){let n=t?.inputs?.map(s=>typeof s=="number"?this.inputs[s]:s)??this.inputs,r=t?.outputs??[],i=(s,u,l)=>new Kn(this.module,u,this.output(s,l),l),a=(s,u)=>{let l=Bt(s,u);if(!l)throw new Error(`Unsupported data type: ${s}`);let c=l>0?this.backend.gpuDataManager.create(l).id:0;return new Kn(this.module,s,c,u)};return this.backend.run(e,n,r,i,a,this.outputCount)}output(e,t){let n=this.module.stackSave();try{let r=this.module.PTR_SIZE,i=r===4?"i32":"i64",a=this.module.stackAlloc((1+t.length)*r);this.module.setValue(a,t.length,i);for(let s=0;s<t.length;s++)this.module.setValue(a+r*(s+1),t[s],i);return this.module._JsepOutput(this.opKernelContext,e,a)}catch(r){throw new Error(`Failed to generate kernel's output[${e}] with dims [${t}]. If you are running with pre-allocated output, please make sure the output type/dims are correct. Error: ${r}`)}finally{this.module.stackRestore(n)}}},Jh=async(e,t,n,r)=>{let i=t.jsepInit;if(!i)throw new Error("Failed to initialize JSEP. The WebAssembly module is not built with JSEP support.");if(e==="webgpu"){let a=(b_(),wn(Yh)).WebGpuBackend,s=new a;await s.initialize(n,r),i("webgpu",[s,u=>s.alloc(Number(u)),u=>s.free(u),(u,l,c,f=!1)=>{if(f)de("verbose",()=>`[WebGPU] jsepCopyGpuToGpu: src=${Number(u)}, dst=${Number(l)}, size=${Number(c)}`),s.memcpy(Number(u),Number(l));else{de("verbose",()=>`[WebGPU] jsepCopyCpuToGpu: dataOffset=${Number(u)}, gpuDataId=${Number(l)}, size=${Number(c)}`);let p=t.HEAPU8.subarray(Number(u>>>0),Number(u>>>0)+Number(c));s.upload(Number(l),p)}},async(u,l,c)=>{de("verbose",()=>`[WebGPU] jsepCopyGpuToCpu: gpuDataId=${u}, dataOffset=${l}, size=${c}`),await s.download(Number(u),()=>t.HEAPU8.subarray(Number(l)>>>0,Number(l+c)>>>0))},(u,l,c)=>s.createKernel(u,Number(l),c,t.UTF8ToString(t._JsepGetNodeName(Number(l)))),u=>s.releaseKernel(u),(u,l,c,f)=>{de("verbose",()=>`[WebGPU] jsepRun: sessionHandle=${c}, kernel=${u}, contextDataOffset=${l}`);let p=new xc(t,s,Number(l));return s.computeKernel(Number(u),p,f)},()=>s.captureBegin(),()=>s.captureEnd(),()=>s.replay()])}else{let a=new sp(n);i("webnn",[a,()=>a.reserveTensorId(),s=>a.releaseTensorId(s),async(s,u,l,c,f)=>a.ensureTensor(s,u,l,c,f),(s,u)=>{a.uploadTensor(s,u)},async(s,u)=>a.downloadTensor(s,u),(s,u)=>a.registerMLContext(s,u),!!n.trace])}}}),vc,Sa,Ta,gt,kc,Ui,sr,Ia,Ea,Pi,Aa,Ca,za,tm=U(()=>{"use strict";qe(),ky(),Sy(),J(),qt(),la(),ep(),vc=(e,t)=>{ye()._OrtInit(e,t)!==0&&he("Can't initialize onnxruntime.")},Sa=async e=>{vc(e.wasm.numThreads,tr(e.logLevel))},Ta=async(e,t)=>{ye().asyncInit?.();let n=e.webgpu.adapter;if(t==="webgpu"){if(typeof navigator>"u"||!navigator.gpu)throw new Error("WebGPU is not supported in current environment");if(n){if(typeof n.limits!="object"||typeof n.features!="object"||typeof n.requestDevice!="function")throw new Error("Invalid GPU adapter set in `env.webgpu.adapter`. It must be a GPUAdapter object.")}else{let r=e.webgpu.powerPreference;if(r!==void 0&&r!=="low-power"&&r!=="high-performance")throw new Error(`Invalid powerPreference setting: "${r}"`);let i=e.webgpu.forceFallbackAdapter;if(i!==void 0&&typeof i!="boolean")throw new Error(`Invalid forceFallbackAdapter setting: "${i}"`);if(n=await navigator.gpu.requestAdapter({powerPreference:r,forceFallbackAdapter:i}),!n)throw new Error('Failed to get GPU adapter. You may need to enable flag "--enable-unsafe-webgpu" if you are using Chrome.')}}if(t==="webnn"&&(typeof navigator>"u"||!navigator.ml))throw new Error("WebNN is not supported in current environment");{let r=(w_(),wn(Qh)).init;t==="webgpu"&&await r("webgpu",ye(),e,n),t==="webnn"&&await r("webnn",ye(),e)}},gt=new Map,kc=e=>{let t=ye(),n=t.stackSave();try{let r=t.PTR_SIZE,i=t.stackAlloc(2*r);t._OrtGetInputOutputCount(e,i,i+r)!==0&&he("Can't get session input/output count.");let a=r===4?"i32":"i64";return[Number(t.getValue(i,a)),Number(t.getValue(i+r,a))]}finally{t.stackRestore(n)}},Ui=(e,t)=>{let n=ye(),r=n.stackSave(),i=0;try{let a=n.PTR_SIZE,s=n.stackAlloc(2*a);n._OrtGetInputOutputMetadata(e,t,s,s+a)!==0&&he("Can't get session input/output metadata.");let u=Number(n.getValue(s,"*"));i=Number(n.getValue(s+a,"*"));let l=n.HEAP32[i/4];if(l===0)return[u,0];let c=n.HEAPU32[i/4+1],f=[];for(let p=0;p<c;p++){let g=Number(n.getValue(i+8+p*a,"*"));f.push(g!==0?n.UTF8ToString(g):Number(n.getValue(i+8+(p+c)*a,"*")))}return[u,l,f]}finally{n.stackRestore(r),i!==0&&n._OrtFree(i)}},sr=e=>{let t=ye(),n=t._malloc(e.byteLength);if(n===0)throw new Error(`Can't create a session. failed to allocate a buffer of size ${e.byteLength}.`);return t.HEAPU8.set(e,n),[n,e.byteLength]},Ia=async(e,t)=>{let n,r,i=ye();Array.isArray(e)?[n,r]=e:e.buffer===i.HEAPU8.buffer?[n,r]=[e.byteOffset,e.byteLength]:[n,r]=sr(e);let a=0,s=0,u=0,l=[],c=[],f=[];try{if([s,l]=await Jc(t),t?.externalData&&i.mountExternalData){let S=[];for(let E of t.externalData){let A=typeof E=="string"?E:E.path,z=typeof E=="string"?E:E.data;S.push(pa(z).then(v=>{i.mountExternalData(A,v)}))}await Promise.all(S)}for(let S of t?.executionProviders??[])if((typeof S=="string"?S:S.name)==="webnn"){if(i.shouldTransferToMLTensor=!1,typeof S!="string"){let E=S,A=E?.context,z=E?.gpuDevice,v=E?.deviceType,D=E?.powerPreference;A?i.currentContext=A:z?i.currentContext=await i.webnnCreateMLContext(z):i.currentContext=await i.webnnCreateMLContext({deviceType:v,powerPreference:D})}else i.currentContext=await i.webnnCreateMLContext();break}a=await i._OrtCreateSession(n,r,s),i.webgpuOnCreateSession?.(a),a===0&&he("Can't create a session."),i.jsepOnCreateSession?.(),i.currentContext&&(i.webnnRegisterMLContext(a,i.currentContext),i.currentContext=void 0,i.shouldTransferToMLTensor=!0);let[p,g]=kc(a),_=!!t?.enableGraphCapture,y=[],w=[],k=[],x=[],b=[];for(let S=0;S<p;S++){let[E,A,z]=Ui(a,S);E===0&&he("Can't get an input name."),c.push(E);let v=i.UTF8ToString(E);y.push(v),k.push(A===0?{name:v,isTensor:!1}:{name:v,isTensor:!0,type:st(A),shape:z})}for(let S=0;S<g;S++){let[E,A,z]=Ui(a,S+p);E===0&&he("Can't get an output name."),f.push(E);let v=i.UTF8ToString(E);w.push(v),x.push(A===0?{name:v,isTensor:!1}:{name:v,isTensor:!0,type:st(A),shape:z});{if(_&&t?.preferredOutputLocation===void 0){b.push("gpu-buffer");continue}let D=typeof t?.preferredOutputLocation=="string"?t.preferredOutputLocation:t?.preferredOutputLocation?.[v]??"cpu",q=i.webnnIsGraphOutput;if(D==="cpu"&&q&&q(a,v)){b.push("ml-tensor-cpu-output");continue}if(D!=="cpu"&&D!=="cpu-pinned"&&D!=="gpu-buffer"&&D!=="ml-tensor")throw new Error(`Not supported preferred output location: ${D}.`);if(_&&D!=="gpu-buffer")throw new Error(`Not supported preferred output location: ${D}. Only 'gpu-buffer' location is supported when enableGraphCapture is true.`);b.push(D)}}let T=null;return b.some(S=>S==="gpu-buffer"||S==="ml-tensor"||S==="ml-tensor-cpu-output")&&(u=i._OrtCreateBinding(a),u===0&&he("Can't create IO binding."),T={handle:u,outputPreferredLocations:b,outputPreferredLocationsEncoded:b.map(S=>S==="ml-tensor-cpu-output"?"ml-tensor":S).map(S=>Gi(S))}),gt.set(a,[a,c,f,T,_,!1]),[a,y,w,k,x]}catch(p){throw c.forEach(g=>i._OrtFree(g)),f.forEach(g=>i._OrtFree(g)),u!==0&&i._OrtReleaseBinding(u)!==0&&he("Can't release IO binding."),a!==0&&i._OrtReleaseSession(a)!==0&&he("Can't release session."),p}finally{i._free(n),s!==0&&i._OrtReleaseSessionOptions(s)!==0&&he("Can't release session options."),l.forEach(p=>i._free(p)),i.unmountExternalData?.()}},Ea=e=>{let t=ye(),n=gt.get(e);if(!n)throw new Error(`cannot release session. invalid session id: ${e}`);let[r,i,a,s,u]=n;s&&(u&&t._OrtClearBoundOutputs(s.handle)!==0&&he("Can't clear bound outputs."),t._OrtReleaseBinding(s.handle)!==0&&he("Can't release IO binding.")),t.jsepOnReleaseSession?.(e),t.webnnOnReleaseSession?.(e),t.webgpuOnReleaseSession?.(e),i.forEach(l=>t._OrtFree(l)),a.forEach(l=>t._OrtFree(l)),t._OrtReleaseSession(r)!==0&&he("Can't release session."),gt.delete(e)},Pi=async(e,t,n,r,i,a,s=!1)=>{if(!e){t.push(0);return}let u=ye(),l=u.PTR_SIZE,c=e[0],f=e[1],p=e[3],g=p,_,y;if(c==="string"&&(p==="gpu-buffer"||p==="ml-tensor"))throw new Error("String tensor is not supported on GPU.");if(s&&p!=="gpu-buffer")throw new Error(`External buffer must be provided for input/output index ${a} when enableGraphCapture is true.`);if(p==="gpu-buffer"){let x=e[2].gpuBuffer;y=Bt(Rt(c),f);{let b=u.jsepRegisterBuffer;if(!b)throw new Error('Tensor location "gpu-buffer" is not supported without using WebGPU.');_=b(r,a,x,y)}}else if(p==="ml-tensor"){let x=e[2].mlTensor;y=Bt(Rt(c),f);let b=u.webnnRegisterMLTensor;if(!b)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');_=b(r,x,Rt(c),f)}else{let x=e[2];if(Array.isArray(x)){y=l*x.length,_=u._malloc(y),n.push(_);for(let b=0;b<x.length;b++){if(typeof x[b]!="string")throw new TypeError(`tensor data at index ${b} is not a string`);u.setValue(_+b*l,Ke(x[b],n),"*")}}else{let b=u.webnnIsGraphInput,T=u.webnnIsGraphOutput;if(c!=="string"&&b&&T){let S=u.UTF8ToString(i);if(b(r,S)||T(r,S)){let E=Rt(c);y=Bt(E,f),g="ml-tensor";let A=u.webnnCreateTemporaryTensor,z=u.webnnUploadTensor;if(!A||!z)throw new Error('Tensor location "ml-tensor" is not supported without using WebNN.');let v=await A(r,E,f);z(v,new Uint8Array(x.buffer,x.byteOffset,x.byteLength)),_=v}else y=x.byteLength,_=u._malloc(y),n.push(_),u.HEAPU8.set(new Uint8Array(x.buffer,x.byteOffset,y),_)}else y=x.byteLength,_=u._malloc(y),n.push(_),u.HEAPU8.set(new Uint8Array(x.buffer,x.byteOffset,y),_)}}let w=u.stackSave(),k=u.stackAlloc(4*f.length);try{f.forEach((b,T)=>u.setValue(k+T*l,b,l===4?"i32":"i64"));let x=u._OrtCreateTensor(Rt(c),_,y,k,f.length,Gi(g));x===0&&he(`Can't create tensor for input/output. session=${r}, index=${a}.`),t.push(x)}finally{u.stackRestore(w)}},Aa=async(e,t,n,r,i,a)=>{let s=ye(),u=s.PTR_SIZE,l=gt.get(e);if(!l)throw new Error(`cannot run inference. invalid session id: ${e}`);let c=l[0],f=l[1],p=l[2],g=l[3],_=l[4],y=l[5],w=t.length,k=r.length,x=0,b=[],T=[],S=[],E=[],A=[],z=s.stackSave(),v=s.stackAlloc(w*u),D=s.stackAlloc(w*u),q=s.stackAlloc(k*u),Y=s.stackAlloc(k*u);try{[x,b]=Qc(a),Nt("wasm prepareInputOutputTensor");for(let O=0;O<w;O++)await Pi(n[O],T,E,e,f[t[O]],t[O],_);for(let O=0;O<k;O++)await Pi(i[O],S,E,e,p[r[O]],w+r[O],_);Dt("wasm prepareInputOutputTensor");for(let O=0;O<w;O++)s.setValue(v+O*u,T[O],"*"),s.setValue(D+O*u,f[t[O]],"*");for(let O=0;O<k;O++)s.setValue(q+O*u,S[O],"*"),s.setValue(Y+O*u,p[r[O]],"*");if(g&&!y){let{handle:O,outputPreferredLocations:P,outputPreferredLocationsEncoded:ee}=g;if(f.length!==w)throw new Error(`input count from feeds (${w}) is expected to be always equal to model's input count (${f.length}).`);Nt("wasm bindInputsOutputs");for(let te=0;te<w;te++){let Z=t[te];await s._OrtBindInput(O,f[Z],T[te])!==0&&he(`Can't bind input[${te}] for session=${e}.`)}for(let te=0;te<k;te++){let Z=r[te];i[te]?.[3]?(A.push(S[te]),s._OrtBindOutput(O,p[Z],S[te],0)!==0&&he(`Can't bind pre-allocated output[${te}] for session=${e}.`)):s._OrtBindOutput(O,p[Z],0,ee[Z])!==0&&he(`Can't bind output[${te}] to ${P[te]} for session=${e}.`)}Dt("wasm bindInputsOutputs"),gt.set(e,[c,f,p,g,_,!0])}s.jsepOnRunStart?.(c),s.webnnOnRunStart?.(c);let W;g?W=await s._OrtRunWithBinding(c,g.handle,k,q,x):W=await s._OrtRun(c,D,v,w,Y,k,q,x),W!==0&&he("failed to call OrtRun().");let H=[],oe=[];Nt("wasm ProcessOutputTensor");for(let O=0;O<k;O++){let P=Number(s.getValue(q+O*u,"*"));if(P===S[O]||A.includes(S[O])){H.push(i[O]),P!==S[O]&&s._OrtReleaseTensor(P)!==0&&he("Can't release tensor.");continue}let ee=s.stackSave(),te=s.stackAlloc(4*u),Z=!1,ie,N=0;try{s._OrtGetTensorData(P,te,te+u,te+2*u,te+3*u)!==0&&he(`Can't access output tensor data on index ${O}.`);let Q=u===4?"i32":"i64",K=Number(s.getValue(te,Q));N=s.getValue(te+u,"*");let V=s.getValue(te+u*2,"*"),$e=Number(s.getValue(te+u*3,Q)),Oe=[];for(let me=0;me<$e;me++)Oe.push(Number(s.getValue(V+me*u,Q)));s._OrtFree(V)!==0&&he("Can't free memory for tensor dims.");let xe=Oe.reduce((me,ve)=>me*ve,1);ie=st(K);let Ae=g?.outputPreferredLocations[r[O]];if(ie==="string"){if(Ae==="gpu-buffer"||Ae==="ml-tensor")throw new Error("String tensor is not supported on GPU.");let me=[];for(let ve=0;ve<xe;ve++){let Re=s.getValue(N+ve*u,"*"),vt=s.getValue(N+(ve+1)*u,"*"),kn=ve===xe-1?void 0:vt-Re;me.push(s.UTF8ToString(Re,kn))}H.push([ie,Oe,me,"cpu"])}else if(Ae==="gpu-buffer"&&xe>0){let me=s.jsepGetBuffer;if(!me)throw new Error('preferredLocation "gpu-buffer" is not supported without using WebGPU.');let ve=me(N),Re=Bt(K,xe);if(Re===void 0||!da(ie))throw new Error(`Unsupported data type: ${ie}`);Z=!0,H.push([ie,Oe,{gpuBuffer:ve,download:s.jsepCreateDownloader(ve,Re,ie),dispose:()=>{s._OrtReleaseTensor(P)!==0&&he("Can't release tensor.")}},"gpu-buffer"])}else if(Ae==="ml-tensor"&&xe>0){let me=s.webnnEnsureTensor,ve=s.webnnIsGraphInputOutputTypeSupported;if(!me||!ve)throw new Error('preferredLocation "ml-tensor" is not supported without using WebNN.');if(Bt(K,xe)===void 0||!ca(ie))throw new Error(`Unsupported data type: ${ie}`);if(!ve(e,ie,!1))throw new Error(`preferredLocation "ml-tensor" for ${ie} output is not supported by current WebNN Context.`);let Re=await me(e,N,K,Oe,!1);Z=!0,H.push([ie,Oe,{mlTensor:Re,download:s.webnnCreateMLTensorDownloader(N,ie),dispose:()=>{s.webnnReleaseTensorId(N),s._OrtReleaseTensor(P)}},"ml-tensor"])}else if(Ae==="ml-tensor-cpu-output"&&xe>0){let me=s.webnnCreateMLTensorDownloader(N,ie)(),ve=H.length;Z=!0,oe.push((async()=>{let Re=[ve,await me];return s.webnnReleaseTensorId(N),s._OrtReleaseTensor(P),Re})()),H.push([ie,Oe,[],"cpu"])}else{let me=or(ie),ve=new me(xe);new Uint8Array(ve.buffer,ve.byteOffset,ve.byteLength).set(s.HEAPU8.subarray(N,N+ve.byteLength)),H.push([ie,Oe,ve,"cpu"])}}finally{s.stackRestore(ee),ie==="string"&&N&&s._free(N),Z||s._OrtReleaseTensor(P)}}g&&!_&&(s._OrtClearBoundOutputs(g.handle)!==0&&he("Can't clear bound outputs."),gt.set(e,[c,f,p,g,_,!1]));for(let[O,P]of await Promise.all(oe))H[O][2]=P;return Dt("wasm ProcessOutputTensor"),H}finally{s.webnnOnRunEnd?.(c),s.stackRestore(z),T.forEach(W=>s._OrtReleaseTensor(W)),S.forEach(W=>s._OrtReleaseTensor(W)),E.forEach(W=>s._free(W)),x!==0&&s._OrtReleaseRunOptions(x),b.forEach(W=>s._free(W))}},Ca=e=>{let t=ye(),n=gt.get(e);if(!n)throw new Error("invalid session id");let r=n[0],i=t._OrtEndProfiling(r);i===0&&he("Can't get an profile file name."),t._OrtFree(i)},za=e=>{let t=[];for(let n of e){let r=n[2];!Array.isArray(r)&&"buffer"in r&&t.push(r.buffer)}return t}}),yt,Pe,Ht,hn,mn,Xn,Li,Yn,zt,Ot,Sc,nm,rm,im,am,sm,om,um,lm=U(()=>{"use strict";qe(),tm(),qt(),oa(),yt=()=>!!we.wasm.proxy&&typeof document<"u",Ht=!1,hn=!1,mn=!1,Yn=new Map,zt=(e,t)=>{let n=Yn.get(e);n?n.push(t):Yn.set(e,[t])},Ot=()=>{if(Ht||!hn||mn||!Pe)throw new Error("worker not ready")},Sc=e=>{switch(e.data.type){case"init-wasm":Ht=!1,e.data.err?(mn=!0,Li[1](e.data.err)):(hn=!0,Li[0]()),Xn&&(URL.revokeObjectURL(Xn),Xn=void 0);break;case"init-ep":case"copy-from":case"create":case"release":case"run":case"end-profiling":{let t=Yn.get(e.data.type);e.data.err?t.shift()[1](e.data.err):t.shift()[0](e.data.out);break}default:}},nm=async()=>{if(!hn){if(Ht)throw new Error("multiple calls to 'initWasm()' detected.");if(mn)throw new Error("previous call to 'initWasm()' failed.");if(Ht=!0,yt())return new Promise((e,t)=>{Pe?.terminate(),Yc().then(([n,r])=>{try{Pe=r,Pe.onerror=a=>t(a),Pe.onmessage=Sc,Li=[e,t];let i={type:"init-wasm",in:we};!i.in.wasm.wasmPaths&&(n||Wi)&&(i.in.wasm.wasmPaths={wasm:new URL("ort-wasm-simd-threaded.jsep.wasm",import.meta.url).href}),Pe.postMessage(i),Xn=n}catch(i){t(i)}},t)});try{await ua(we.wasm),await Sa(we),hn=!0}catch(e){throw mn=!0,e}finally{Ht=!1}}},rm=async e=>{if(yt())return Ot(),new Promise((t,n)=>{zt("init-ep",[t,n]);let r={type:"init-ep",in:{epName:e,env:we}};Pe.postMessage(r)});await Ta(we,e)},im=async e=>yt()?(Ot(),new Promise((t,n)=>{zt("copy-from",[t,n]);let r={type:"copy-from",in:{buffer:e}};Pe.postMessage(r,[e.buffer])})):sr(e),am=async(e,t)=>{if(yt()){if(t?.preferredOutputLocation)throw new Error('session option "preferredOutputLocation" is not supported for proxy.');return Ot(),new Promise((n,r)=>{zt("create",[n,r]);let i={type:"create",in:{model:e,options:{...t}}},a=[];e instanceof Uint8Array&&a.push(e.buffer),Pe.postMessage(i,a)})}else return Ia(e,t)},sm=async e=>{if(yt())return Ot(),new Promise((t,n)=>{zt("release",[t,n]);let r={type:"release",in:e};Pe.postMessage(r)});Ea(e)},om=async(e,t,n,r,i,a)=>{if(yt()){if(n.some(s=>s[3]!=="cpu"))throw new Error("input tensor on GPU is not supported for proxy.");if(i.some(s=>s))throw new Error("pre-allocated output tensor is not supported for proxy.");return Ot(),new Promise((s,u)=>{zt("run",[s,u]);let l=n,c={type:"run",in:{sessionId:e,inputIndices:t,inputs:l,outputIndices:r,options:a}};Pe.postMessage(c,za(l))})}else return Aa(e,t,n,r,i,a)},um=async e=>{if(yt())return Ot(),new Promise((t,n)=>{zt("end-profiling",[t,n]);let r={type:"end-profiling",in:e};Pe.postMessage(r)});Ca(e)}}),qi,Tc,dm,$_=U(()=>{"use strict";qe(),lm(),J(),sa(),ep(),qi=(e,t)=>{switch(e.location){case"cpu":return[e.type,e.dims,e.data,"cpu"];case"gpu-buffer":return[e.type,e.dims,{gpuBuffer:e.gpuBuffer},"gpu-buffer"];case"ml-tensor":return[e.type,e.dims,{mlTensor:e.mlTensor},"ml-tensor"];default:throw new Error(`invalid data location: ${e.location} for ${t()}`)}},Tc=e=>{switch(e[3]){case"cpu":return new Le(e[0],e[2],e[1]);case"gpu-buffer":{let t=e[0];if(!da(t))throw new Error(`not supported data type: ${t} for deserializing GPU tensor`);let{gpuBuffer:n,download:r,dispose:i}=e[2];return Le.fromGpuBuffer(n,{dataType:t,dims:e[1],download:r,dispose:i})}case"ml-tensor":{let t=e[0];if(!ca(t))throw new Error(`not supported data type: ${t} for deserializing MLTensor tensor`);let{mlTensor:n,download:r,dispose:i}=e[2];return Le.fromMLTensor(n,{dataType:t,dims:e[1],download:r,dispose:i})}default:throw new Error(`invalid data location: ${e[3]}`)}},dm=class{async fetchModelAndCopyToWasmMemory(e){return im(await pa(e))}async loadModel(e,t){et();let n;typeof e=="string"?n=await this.fetchModelAndCopyToWasmMemory(e):n=e,[this.sessionId,this.inputNames,this.outputNames,this.inputMetadata,this.outputMetadata]=await am(n,t),Xe()}async dispose(){return sm(this.sessionId)}async run(e,t,n){et();let r=[],i=[];Object.entries(e).forEach(p=>{let g=p[0],_=p[1],y=this.inputNames.indexOf(g);if(y===-1)throw new Error(`invalid input '${g}'`);r.push(_),i.push(y)});let a=[],s=[];Object.entries(t).forEach(p=>{let g=p[0],_=p[1],y=this.outputNames.indexOf(g);if(y===-1)throw new Error(`invalid output '${g}'`);a.push(_),s.push(y)});let u=r.map((p,g)=>qi(p,()=>`input "${this.inputNames[i[g]]}"`)),l=a.map((p,g)=>p?qi(p,()=>`output "${this.outputNames[s[g]]}"`):null),c=await om(this.sessionId,i,u,s,l,n),f={};for(let p=0;p<c.length;p++)f[this.outputNames[s[p]]]=a[p]??Tc(c[p]);return Xe(),f}startProfiling(){}endProfiling(){um(this.sessionId)}}}),cm={};Zt(cm,{OnnxruntimeWebAssemblyBackend:()=>na,initializeFlags:()=>ta,wasmBackend:()=>pm});var ta,na,pm,x_=U(()=>{"use strict";qe(),lm(),$_(),ta=()=>{(typeof we.wasm.initTimeout!="number"||we.wasm.initTimeout<0)&&(we.wasm.initTimeout=0);let e=we.wasm.simd;if(typeof e!="boolean"&&e!==void 0&&e!=="fixed"&&e!=="relaxed"&&(console.warn(`Property "env.wasm.simd" is set to unknown value "${e}". Reset it to \`false\` and ignore SIMD feature checking.`),we.wasm.simd=!1),typeof we.wasm.proxy!="boolean"&&(we.wasm.proxy=!1),typeof we.wasm.trace!="boolean"&&(we.wasm.trace=!1),typeof we.wasm.numThreads!="number"||!Number.isInteger(we.wasm.numThreads)||we.wasm.numThreads<=0)if(typeof self<"u"&&!self.crossOriginIsolated)we.wasm.numThreads=1;else{let t=typeof navigator>"u"?sy("node:os").cpus().length:navigator.hardwareConcurrency;we.wasm.numThreads=Math.min(4,Math.ceil((t||1)/2))}},na=class{async init(e){ta(),await nm(),await rm(e)}async createInferenceSessionHandler(e,t){let n=new dm;return await n.loadModel(e,t),n}},pm=new na});qe();qe();qe();var v_="1.30.0";{let e=(x_(),wn(cm)).wasmBackend;jt("webgpu",e,5),jt("webnn",e,5),jt("cpu",e,10),jt("wasm",e,10)}Object.defineProperty(we.versions,"web",{value:v_,enumerable:!0});var fm=new ArrayBuffer(4),q1=new Float32Array(fm),W1=new Uint32Array(fm);var k_=["tie","hammer-on","pull-off","slide","slur"],S_=["Sl","Po","H","R","p","h","x","Harm."];var T_=["whole","half","quarter","eighth","16th","32nd"],xt={banjo5:{courses:1,kind:"banjo5",shortStrings:[{startFret:5,string:5}],strings:5},guitar:{courses:1,kind:"guitar",shortStrings:[],strings:6},mandolin:{courses:2,kind:"mandolin",shortStrings:[],strings:4},tenorBanjo:{courses:1,kind:"tenorBanjo",shortStrings:[],strings:4}},$t=3840,I_={"16th":$t/16,"32nd":$t/32,eighth:$t/8,half:$t/2,quarter:$t/4,whole:$t},vn=e=>I_[e.value]*(2-2**-e.dots),bm=e=>$t*e.num/e.den,mm=e=>e/($t/4),E_=["quarter","eighth","16th","32nd"];function Oa(e){if(e.kind==="none")return;let t=E_[e.beams];return t===void 0?void 0:{dots:Math.min(2,e.dots),value:t}}var gm=e=>e==="grace"?0:vn(e),A_=(e,t,n,r,i)=>(e.repeatEnd||t)&&r!==void 0&&n+r===i,C_=e=>z_.find(t=>vn(t)===e),z_=[{dots:0,value:"whole"},{dots:1,value:"half"},{dots:0,value:"half"}];function wm(e){let t=[];for(let[n,r]of e.entries()){let a=[void 0,...[...r.barlines].sort((u,l)=>u.x-l.x),void 0],s=!0;for(let u=0;u+1<a.length;u+=1){let l=a[u],c=a[u+1],f=y=>(l===void 0||y>l.x)&&(c===void 0||y<c.x),p=r.events.flatMap((y,w)=>f(y.x)?[w]:[]),g=r.unreadFrets??[],_=g.flatMap((y,w)=>f(y.x)?[w]:[]);p.length+_.length!==0&&(t.push({events:p,repeatEnd:c?.repeatEnd??!1,repeatStart:l?.repeatStart??!1,system:n,systemBreakBefore:s&&n>0,unread:_,unreadTicks:_.reduce((y,w)=>{let k=g[w]?.stem,x=k===void 0?void 0:Oa(k);return y+(x===void 0?0:vn(x))},0)}),s=!1)}}return t}function Ma(e,t,n){let r=t.map(c=>c.map(f=>f??{dots:0,value:"half"})),i=bm(n),a=c=>c.events.reduce((f,p)=>{let g=t[c.system]?.[p];return f+(g===void 0?Number.NaN:gm(g))},c.unreadTicks),s=(c,f)=>{let p=a(c);return f>1&&p>0&&p<=i/2?p:void 0},u;return{checks:e.map((c,f)=>{let p=c.events.map(b=>t[c.system]?.[b]),g=p.reduce((b,T)=>b+(T?gm(T):0),c.unreadTicks),_=p.filter(b=>b===void 0).length,y=_===0?void 0:C_((i-g)/_);for(let[b,T]of c.events.entries())y!==void 0&&p[b]===void 0&&(r[c.system][T]=y);let w=f===0||c.repeatStart;u=w?s(c,e.length):u;let k=w&&u!==void 0,x=!w&&_===0&&A_(c,f===e.length-1,g,u,i);return{bar:f,expected:mm(i),fits:_===0?g===i||k||x:y!==void 0,open:_,pickup:k,read:mm(g+(y===void 0?0:_*vn(y))),system:c.system,...c.unread.length===0?{}:{unreadFrets:c.unread.length}}}),durations:r}}var O_=[{den:4,num:4},{den:4,num:2},{den:4,num:3},{den:8,num:6},{den:2,num:2},{den:8,num:9},{den:8,num:12}],M_=.25,$m=e=>`${e.num}/${e.den}`,xn=e=>e.some(t=>t.readFrom==="text_layer")?"text_layer":"page_text";function R_(e){let t=e[0]?.lines??5,n=e.find(a=>a.instrumentName!==void 0)?.instrumentName,r=Object.values(xt).filter(a=>a.strings===t);if(n!==void 0&&xt[n.kind].strings===t)return{confidence:n.confidence,evidence:`"${n.text}" over ${t}-line tab`,source:xn(e),status:"read",value:xt[n.kind]};let i=e.find(a=>a.tuning?.status==="read")?.tuning;if(t===5&&i?.status==="read"){let[a,,,s,u]=i.strings.map(rt);if(u!==void 0&&s!==void 0&&a!==void 0&&u>s)return{confidence:i.confidence,evidence:`5 lines and a tuning whose bottom line, ${i.strings[4]}, is above the line over it ("${i.text}"): a five-string banjo's short string`,source:xn(e),status:"read",value:xt.banjo5}}return{candidates:r,confidence:n?.confidence??0,evidence:n===void 0?`${t} lines and no instrument named on the page`:`"${n.text}" names a ${xt[n.kind].strings}-string instrument over a ${t}-line tab`,read:n?.text??null,status:"missing"}}function B_(e,t){return e===void 0?"no tuning printed":e.status==="unknown_name"?`"${e.text}" names a tuning the reader does not know`:`"${e.text}" is a ${e.strings.length}-string tuning over a ${t}-line tab`}function N_(e,t){let n=e[0]?.lines??5,r=Lr(t?.kind??n),i=e.map(a=>a.tuning).find(a=>a!==void 0);return i?.status==="read"?{confidence:i.confidence,evidence:`"${i.text}"${i.source==="named"?", a named tuning":""}`,source:xn(e),status:"read",value:i.strings}:{candidates:r,confidence:i?.confidence??0,evidence:B_(i,n),read:i?.text??null,status:"missing"}}function D_(e){let t=e.map(n=>n.capo).find(n=>n!==void 0);return t===void 0?{evidence:"no capo printed",status:"assumed",value:0}:{confidence:t.confidence,evidence:`"${t.text}"`,source:xn(e),status:"read",value:t.fret}}function U_(e,t,n){let r=e.find(a=>a.timeSignature!==void 0)?.timeSignature;if(r!==void 0)return{confidence:1,evidence:`${r.text} printed at the start of a system`,source:xn(e)==="text_layer"?"text_layer":"page_marks",status:"read",value:{den:r.den,num:r.num}};let i=O_.map(a=>({fit:Ma(t,n,a).checks.filter(s=>s.fits).length,meter:a})).sort((a,s)=>s.fit-a.fit);return{candidates:i.map(a=>a.meter),confidence:0,evidence:`no time signature printed; bars that fit: ${i.map(a=>`${$m(a.meter)} ${a.fit}/${t.length}`).join(", ")}`,read:null,status:"missing"}}function P_(e,t,n,r,i){let a=e.reduce((_,y)=>_+y.events.length,0),s=n.flat().filter(_=>_!==void 0).length,u=[{dots:0,value:"eighth"},{dots:0,value:"quarter"}];if(!i&&s<M_*a){let _=y=>n.map(w=>w.map(k=>k==="grace"?k:y));return{checks:[],prerequisite:{candidates:u.map(_),confidence:0,evidence:`stems under ${s} of ${a} notes: the page draws no rhythm; the candidates give every note ${u.map(y=>`an ${y.value}`).join(", or ")}`,read:null,status:"missing"}}}if(r===void 0)return{checks:[],prerequisite:{candidates:[],confidence:0,evidence:"durations are checked against the meter, which is missing",read:`stems under ${s} of ${a} notes`,status:"missing"}};let{checks:l,durations:c}=Ma(t,n,r),f=l.filter(_=>_.fits).length,p=l.filter(_=>!_.fits),g=`${f} of ${l.length} bars sum to ${$m(r)}`;return{checks:l,prerequisite:p.length===0?{confidence:1,evidence:g,source:i?"musician":"page_marks",status:"read",value:c}:{candidates:[c],confidence:l.length===0?0:f/l.length,evidence:`${g}; not: ${p.map(_=>`bar ${_.bar+1} (system ${_.system+1}) holds ${_.read} of ${_.expected} quarters${L_(_.open)}`).join(", ")}`,read:`stems under ${s} of ${a} notes`,status:"missing"}}}var L_=e=>e===0?"":e===1?" and a note with no stem":` and ${e} notes with no stem`,ym=e=>e.status==="missing"?void 0:e.value,ur=e=>({confidence:1,evidence:"the musician's answer",source:"musician",status:"read",value:e});function q_(e,t){let n=e.map(r=>r.events.map(i=>i.grace?"grace":Oa(i.stem)));if(t===void 0)return n;if("uniform"in t)return n.map(r=>r.map(i=>i==="grace"?i:t.uniform));for(let{duration:r,event:i,system:a}of t.events){let s=n[a];s!==void 0&&i>=0&&i<s.length&&(s[i]=r)}return n}function xm(e,t={}){let n=e[0]?.lines??5,r=t.instrument!==void 0&&xt[t.instrument].strings===n?ur(xt[t.instrument]):_m(R_(e),t.instrument,"instrument"),i=t.tuning!==void 0&&t.tuning.length===n&&t.tuning.every(W_)?ur(t.tuning):_m(N_(e,ym(r)),t.tuning,"tuning"),a=t.capo!==void 0&&Number.isInteger(t.capo)&&t.capo>=0&&t.capo<=12?ur(t.capo):D_(e),s=wm(e),u=q_(e,t.durations),l=t.meter!==void 0&&bm(t.meter)>0?ur(t.meter):U_(e,s,u),c=P_(e,s,u,ym(l),t.durations!==void 0);return{bars:c.checks,capo:a,durations:c.prerequisite,instrument:r,meter:l,tuning:i}}var W_=e=>{try{return rt(e),!0}catch{return!1}};function _m(e,t,n){return t===void 0||e.status!=="missing"?e:{...e,evidence:`${e.evidence}; the answer ${JSON.stringify(t)} does not fit this ${n}`}}var G_=["instrument","tuning","capo","meter","durations"];function vm(e){return G_.flatMap(t=>{let n=e[t];return n.status==="missing"?[{field:t,...n}]:[]})}function F_(e,t={}){let n=xm(e,t),r=vm(n),[i,...a]=r;if(i!==void 0)return{needs:[i,...a],ok:!1,prerequisites:n};let{capo:s,durations:u,instrument:l,meter:c,tuning:f}=n;if(l.status==="missing"||f.status==="missing"||s.status==="missing"||c.status==="missing"||u.status==="missing")throw new Error("unreachable: a missing prerequisite with no need");return{ok:!0,prerequisites:n,tune:V_(e,{capo:s.value,durations:u.value,instrument:l.value,meter:c.value,tuning:f.value})}}function V_(e,t){let n=t.tuning.map(rt),r=new Map,i=new Set,a=new Set,s=(p,g,_)=>`${p}:${g}:${_}`;for(let[p,g]of e.entries())for(let _ of g.slurs){if(_.kind==="tie"){a.add(s(p,_.from,_.string)),i.add(s(p,_.to,_.string));continue}let y=s(p,_.from,_.string);r.set(y,[...r.get(y)??[],_.kind])}let u=wm(e),{checks:l}=Ma(u,t.durations.map(p=>[...p]),t.meter),c=(p,g)=>_=>({fret:_.fret,midi:n[_.string-1]+t.capo+_.fret,string:_.string,techniques:r.get(s(p,g,_.string))??[],tieFromPrevious:i.has(s(p,g,_.string)),tieToNext:a.has(s(p,g,_.string))});return{bars:u.map((p,g)=>{let _=[],y=[];for(let b of p.events){let T=e[p.system].events[b]?.notes;if(T===void 0)continue;let[S,...E]=T.map(c(p.system,b));if(S===void 0)continue;let A=[S,...E],z=t.durations[p.system]?.[b];if(z==="grace"){y.push(A);continue}_.push({duration:z??{dots:0,value:"quarter"},event:b,graces:y,notes:A,system:p.system}),y=[]}let w=e[p.system],k=b=>w.events[b.event]?.x??0,x=p.unread.flatMap(b=>{let T=w.unreadFrets?.[b],S=T===void 0?void 0:Oa(T.stem);return T===void 0||S===void 0?[]:[{before:_.filter(E=>k(E)<T.x).length,duration:S,index:b,...T.string===void 0?{}:{string:T.string},system:p.system,...T.text===void 0?{}:{text:T.text}}]});return{events:_,pickup:l[g]?.pickup??!1,repeatEnd:p.repeatEnd,repeatStart:p.repeatStart,systemBreakBefore:p.systemBreakBefore,...x.length===0?{}:{unread:x}}}),capo:t.capo,instrument:t.instrument,meter:t.meter,tuning:{midi:n,names:t.tuning}}}var H_="0.7.0",j_="8b5dcf7d7bdd1a47911dc0c661c573b957271eab";export{Mr as BACKENDS,j_ as HOMR_COMMIT,H_ as HOMR_VERSION,T_ as NOTE_VALUES,B0 as PROGRESS_STAGES,N0 as RECOGNIZE_ERRORS,xt as TAB_INSTRUMENTS,J0 as TAB_INSTRUMENT_KINDS,k_ as TAB_SLUR_KINDS,S_ as TAB_TECHNIQUES,W0 as columnInPage,q0 as createRecognizer,rt as midiOfPitch,vm as needsOf,ty as pitchTab,F_ as resolveTab,G0 as staffInPage,ey as standardTuning,xm as tabPrerequisites,vn as ticksOf,Lr as tuningCandidates,Po as tuningOf};
/*! Bundled license information:

onnxruntime-web/dist/ort.bundle.min.mjs:
  (*!
   * ONNX Runtime Web v1.30.0
   * Copyright (c) Microsoft Corporation. All rights reserved.
   * Licensed under the MIT License.
   *)

onnxruntime-web/dist/ort.bundle.min.mjs:
  (**
   * @license
   * Copyright 2021 Google LLC. All Rights Reserved.
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   * http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   * =============================================================================
   *)
  (**
   * @license
   * Copyright 2020 Google LLC. All Rights Reserved.
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   * http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   * =============================================================================
   *)
  (**
   * @license
   * Copyright 2019 Google LLC. All Rights Reserved.
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   * http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   * =============================================================================
   *)
*/
