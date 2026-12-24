(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,751467,a=>{"use strict";var b=a.i(843476),c=a.i(433438),d=a.i(995187);let e=[{id:"format",label:"Output",defaultValue:"dataurl",kind:"select",options:[{value:"dataurl",label:"Data URL"},{value:"raw",label:"Raw Base64"},{value:"css",label:"CSS background"},{value:"html",label:"HTML <img>"},{value:"markdown",label:"Markdown"},{value:"json",label:"JSON"}]}],f=async(a,b,c)=>(0,d.D)(new Uint8Array(await c.arrayBuffer()),c.type,b.format);a.s(["ImageToBase64Page",0,function(){return(0,b.jsx)(c.f,{name:"Image To Base64",description:"Convert an image to a Base64 data URL, CSS, HTML or Markdown snippet.",controls:e,report:f,reportFile:"image-to-base64.txt"})}])},995187,a=>{"use strict";let b=(a,c)=>c?b(c,a%c):a;a.s(["D",0,function(a,b,c){if(a.length>0xf00000)throw Error("Use an image under 15 MB; Base64 makes it a third larger again.");let d=function(a){let b="";for(let c=0;c<a.length;c+=32768)b+=String.fromCharCode(...a.subarray(c,c+32768));return btoa(b)}(a),e=b||"application/octet-stream",f=`data:${e};base64,${d}`;switch(c){case"raw":return d;case"css":return`background-image: url("${f}");`;case"html":return`<img src="${f}" alt="">`;case"markdown":return`![image](${f})`;case"json":return JSON.stringify({mimeType:e,base64:d});default:return f}},"_",0,function(a,c){let d=b(a.width,a.height),e=a.width*a.height/1e6,f=0;for(let b=3;b<a.pixels.length;b+=4)a.pixels[b]<255&&f++;let g=c.size/1024;return`File: ${c.name}
Type: ${c.type||"unknown"}
Size: ${g>=1024?`${(g/1024).toFixed(2)} MB`:`${g.toFixed(1)} KB`} (${c.size.toLocaleString("en-US")} bytes)

Width: ${a.width} px
Height: ${a.height} px
Aspect ratio: ${a.width/d}:${a.height/d} (${(a.width/a.height).toFixed(4)})
Megapixels: ${e.toFixed(2)} MP
Orientation: ${a.width===a.height?"square":a.width>a.height?"landscape":"portrait"}
Transparency: ${f?`${(f/(a.width*a.height)*100).toFixed(1)}% of pixels are see-through`:"none (fully opaque)"}

Print size at 300 DPI: ${(a.width/300).toFixed(2)} \xd7 ${(a.height/300).toFixed(2)} in
Print size at 72 DPI: ${(a.width/72).toFixed(2)} \xd7 ${(a.height/72).toFixed(2)} in`}])},986120,function(a){a.n(a.i(751467))},655781,a=>{a.v(a=>Promise.resolve().then(()=>a(552629)))},356902,a=>{a.v(a=>Promise.resolve().then(()=>a(60774)))}]);