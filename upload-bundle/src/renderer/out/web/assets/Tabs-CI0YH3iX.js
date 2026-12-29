import{du as Bt,dE as pe,dF as Lt,d as ie,bI as Wt,bJ as Et,bK as _t,F as I,bL as _e,a3 as At,C as q,I as It,o as s,e as p,f as S,n as g,a9 as ve,S as F,J as _,bS as Ve,b_ as Ot,bQ as jt,K as Ht,E as ae,dG as Ft,c as r,a as y,i as l,b as P,h as Mt,a4 as Dt,D as re,dH as Nt,V as Ue,ck as Ce,dI as we,u as Vt,j as Ut,Z as Xt,_ as ne,ay as Gt,dJ as Kt,L as Jt,$ as Yt,ch as Ae,bX as Ie,dK as qt,ai as oe,a7 as G,bP as fe,ag as Zt,ak as Qt,dL as ea,cu as Oe,p as ta,dM as aa,a6 as K,a2 as ue}from"./index-hgU-2GTe.js";import{A as ra}from"./Add-BTgiMjmo.js";var na=/\s/;function oa(e){for(var o=e.length;o--&&na.test(e.charAt(o)););return o}var ia=/^\s+/;function sa(e){return e&&e.slice(0,oa(e)+1).replace(ia,"")}var je=NaN,la=/^[-+]0x[0-9a-f]+$/i,da=/^0b[01]+$/i,ca=/^0o[0-7]+$/i,ba=parseInt;function He(e){if(typeof e=="number")return e;if(Bt(e))return je;if(pe(e)){var o=typeof e.valueOf=="function"?e.valueOf():e;e=pe(o)?o+"":o}if(typeof e!="string")return e===0?e:+e;e=sa(e);var i=da.test(e);return i||ca.test(e)?ba(e.slice(2),i?2:8):la.test(e)?je:+e}var Se=function(){return Lt.Date.now()},fa="Expected a function",ua=Math.max,pa=Math.min;function va(e,o,i){var f,c,R,v,b,h,m=0,O=!1,B=!1,A=!0;if(typeof e!="function")throw new TypeError(fa);o=He(o)||0,pe(i)&&(O=!!i.leading,B="maxWait"in i,R=B?ua(He(i.maxWait)||0,o):R,A="trailing"in i?!!i.trailing:A);function j(u){var $=f,N=c;return f=c=void 0,m=u,v=e.apply(N,$),v}function L(u){return m=u,b=setTimeout(W,o),O?j(u):v}function z(u){var $=u-h,N=u-m,H=o-$;return B?pa(H,R-N):H}function M(u){var $=u-h,N=u-m;return h===void 0||$>=o||$<0||B&&N>=R}function W(){var u=Se();if(M(u))return J(u);b=setTimeout(W,z(u))}function J(u){return b=void 0,A&&f?j(u):(f=c=void 0,v)}function Z(){b!==void 0&&clearTimeout(b),m=0,f=h=c=b=void 0}function U(){return b===void 0?v:J(Se())}function D(){var u=Se(),$=M(u);if(f=arguments,c=this,h=u,$){if(b===void 0)return L(h);if(B)return clearTimeout(b),b=setTimeout(W,o),j(h)}return b===void 0&&(b=setTimeout(W,o)),v}return D.cancel=Z,D.flush=U,D}var ha="Expected a function";function ga(e,o,i){var f=!0,c=!0;if(typeof e!="function")throw new TypeError(ha);return pe(i)&&(f="leading"in i?!!i.leading:f,c="trailing"in i?!!i.trailing:c),va(e,o,{leading:f,maxWait:o,trailing:c})}const ma=_e(".v-x-scroll",{overflow:"auto",scrollbarWidth:"none"},[_e("&::-webkit-scrollbar",{width:0,height:0})]),xa=ie({name:"XScroll",props:{disabled:Boolean,onScroll:Function},setup(){const e=I(null);function o(c){!(c.currentTarget.offsetWidth<c.currentTarget.scrollWidth)||c.deltaY===0||(c.currentTarget.scrollLeft+=c.deltaY+c.deltaX,c.preventDefault())}const i=Et();return ma.mount({id:"vueuc/x-scroll",head:!0,anchorMetaName:_t,ssr:i}),Object.assign({selfRef:e,handleWheel:o},{scrollTo(...c){var R;(R=e.value)===null||R===void 0||R.scrollTo(...c)}})},render(){return Wt("div",{ref:"selfRef",onScroll:this.onScroll,onWheel:this.disabled?void 0:this.handleWheel,class:"v-x-scroll"},this.$slots)}});var ya=ie({name:"ChevronLeft",render(){return(()=>{const e=At("dfe229c2639b2082");return e[0]||(e[0]=q("svg",{viewBox:"0 0 16 16",fill:"none",xmlns:"http://www.w3.org/2000/svg"},[q("path",{d:"M10.3536 3.14645C10.5488 3.34171 10.5488 3.65829 10.3536 3.85355L6.20711 8L10.3536 12.1464C10.5488 12.3417 10.5488 12.6583 10.3536 12.8536C10.1583 13.0488 9.84171 13.0488 9.64645 12.8536L5.14645 8.35355C4.95118 8.15829 4.95118 7.84171 5.14645 7.64645L9.64645 3.14645C9.84171 2.95118 10.1583 2.95118 10.3536 3.14645Z",fill:"currentColor"})],-1))})()}});const Xe=It("n-tabs"),Ca={tab:[String,Number,Object,Function],name:{type:[String,Number],required:!0},disabled:Boolean,displayDirective:{type:String,default:"if"},closable:{type:Boolean,default:void 0},tabProps:Object,label:[String,Number,Object,Function]},wa=["data-name","data-disabled"],Sa={internalLeftPadded:Boolean,internalAddable:Boolean,internalCreatedByPane:Boolean,...Ft(Ca,["displayDirective"])};var ze=ie({__TAB__:!0,inheritAttrs:!1,name:"Tab",props:Sa,setup(e){const{mergedClsPrefixRef:o,valueRef:i,typeRef:f,closableRef:c,tabStyleRef:R,addTabStyleRef:v,tabClassRef:b,addTabClassRef:h,tabChangeIdRef:m,onBeforeLeaveRef:O,triggerRef:B,handleAdd:A,activateTab:j,handleClose:L}=Ht(Xe);return{trigger:B,mergedClosable:ae(()=>{if(e.internalAddable)return!1;const{closable:z}=e;return z===void 0?c.value:z}),style:R,addStyle:v,tabClass:b,addTabClass:h,clsPrefix:o,value:i,type:f,handleClose(z){z.stopPropagation(),!e.disabled&&L(e.name)},activateTab(){if(e.disabled)return;if(e.internalAddable){A();return}const{name:z}=e,M=++m.id;if(z!==i.value){const{value:W}=O;W?Promise.resolve(W(e.name,i.value)).then(J=>{J&&m.id===M&&j(z)}):j(z)}}}},render(){const{internalAddable:e,clsPrefix:o,name:i,disabled:f,label:c,tab:R,value:v,mergedClosable:b,trigger:h,$slots:{default:m}}=this,O=c??R;return s(),p("div",{class:S(`${o}-tabs-tab-wrapper`)},[this.internalLeftPadded?(s(),p("div",{key:0,class:S(`${o}-tabs-tab-pad`)},null,2)):g(()=>null),(s(),p("div",ve({key:i,"data-name":i,"data-disabled":f?!0:void 0},ve({class:[`${o}-tabs-tab`,v===i&&`${o}-tabs-tab--active`,f&&`${o}-tabs-tab--disabled`,b&&`${o}-tabs-tab--closable`,e&&`${o}-tabs-tab--addable`,e?this.addTabClass:this.tabClass],onClick:h==="click"?this.activateTab:void 0,onMouseenter:h==="hover"?this.activateTab:void 0,style:e?this.addStyle:this.style},this.internalCreatedByPane?this.tabProps||{}:this.$attrs)),[q("span",{class:S(`${o}-tabs-tab__label`)},[e?(s(),p(F,{key:0},[q("div",{class:S(`${o}-tabs-tab__height-placeholder`)}," ",2),(s(),_(Ve,{clsPrefix:o},{default:()=>(s(),_(ra))},1032,["clsPrefix"]))],64)):(s(),p(F,{key:1},[m?(s(),p(F,{key:0},[g(()=>m())],64)):(s(),p(F,{key:1},[typeof O=="object"?(s(),p(F,{key:0},[g(()=>O)],64)):(s(),p(F,{key:1},[g(()=>Ot(O??i))],64))],64))],64))],2),b&&this.type==="card"?(s(),_(jt,{key:0,clsPrefix:o,class:S(`${o}-tabs-tab__close`),onClick:this.handleClose,disabled:f},null,8,["clsPrefix","class","onClick","disabled"])):g(()=>null)],16,wa))],2)}}),Ra=r("tabs",`
 box-sizing: border-box;
 width: 100%;
 display: flex;
 flex-direction: column;
 transition:
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
`,[y("&.transition-disabled",[r("tabs-tab",`
 transition: none !important;
 `),r("tabs-nav-scroll-content",`
 transition: none !important;
 `),r("tabs-tab-pad",`
 transition: none !important;
 `)]),l("segment-type",[r("tabs-rail",[y("&.transition-disabled",[r("tabs-capsule",`
 transition: none;
 `)])])]),l("top",[r("tab-pane",`
 padding: var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left);
 `)]),l("left",[r("tab-pane",`
 padding: var(--n-pane-padding-right) var(--n-pane-padding-bottom) var(--n-pane-padding-left) var(--n-pane-padding-top);
 `)]),l("left, right",`
 flex-direction: row;
 `,[r("tabs-bar",`
 width: 2px;
 right: 0;
 transition:
 top .2s var(--n-bezier),
 max-height .2s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `),r("tabs-tab",`
 padding: var(--n-tab-padding-vertical); 
 `)]),l("right",`
 flex-direction: row-reverse;
 `,[r("tab-pane",`
 padding: var(--n-pane-padding-left) var(--n-pane-padding-top) var(--n-pane-padding-right) var(--n-pane-padding-bottom);
 `),r("tabs-bar",`
 left: 0;
 `)]),l("bottom",`
 flex-direction: column-reverse;
 justify-content: flex-end;
 `,[r("tab-pane",`
 padding: var(--n-pane-padding-bottom) var(--n-pane-padding-right) var(--n-pane-padding-top) var(--n-pane-padding-left);
 `),r("tabs-bar",`
 top: 0;
 `)]),r("tabs-rail",`
 position: relative;
 padding: 3px;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 background-color: var(--n-color-segment);
 transition: background-color .3s var(--n-bezier);
 display: flex;
 align-items: center;
 `,[r("tabs-capsule",`
 border-radius: var(--n-tab-border-radius);
 position: absolute;
 left: 0;
 top: 0;
 pointer-events: none;
 background-color: var(--n-tab-color-segment);
 box-shadow: 0 1px 3px 0 rgba(0, 0, 0, .08);
 transition: transform 0.3s var(--n-bezier);
 `),r("tabs-tab-wrapper",`
 flex-basis: 0;
 flex-grow: 1;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[r("tabs-tab",`
 overflow: hidden;
 border-radius: var(--n-tab-border-radius);
 width: 100%;
 display: flex;
 align-items: center;
 justify-content: center;
 `,[l("active",`
 font-weight: var(--n-font-weight-strong);
 color: var(--n-tab-text-color-active);
 `),y("&:hover",`
 color: var(--n-tab-text-color-hover);
 `)])])]),l("flex",[r("tabs-nav",`
 width: 100%;
 position: relative;
 `,[r("tabs-wrapper",`
 width: 100%;
 `,[r("tabs-tab",`
 margin-right: 0;
 `)])])]),r("tabs-nav",`
 box-sizing: border-box;
 line-height: 1.5;
 display: flex;
 transition: border-color .3s var(--n-bezier);
 `,[P("prefix, suffix",`
 display: flex;
 align-items: center;
 `),P("prefix","padding-right: 16px;"),P("suffix","padding-left: 16px;")]),l("top, bottom",[y(">",[r("tabs-nav",[r("tabs-nav-scroll-wrapper",[y("&::before",`
 top: 0;
 bottom: 0;
 left: 0;
 width: 20px;
 `),y("&::after",`
 top: 0;
 bottom: 0;
 right: 0;
 width: 20px;
 `),l("shadow-start",[y("&::before",`
 box-shadow: inset 10px 0 8px -8px rgba(0, 0, 0, .12);
 `)]),l("shadow-end",[y("&::after",`
 box-shadow: inset -10px 0 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),l("left, right",[r("tabs-nav-scroll-content",`
 flex-direction: column;
 `),y(">",[r("tabs-nav",[r("tabs-nav-scroll-wrapper",[y("&::before",`
 top: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),y("&::after",`
 bottom: 0;
 left: 0;
 right: 0;
 height: 20px;
 `),l("shadow-start",[y("&::before",`
 box-shadow: inset 0 10px 8px -8px rgba(0, 0, 0, .12);
 `)]),l("shadow-end",[y("&::after",`
 box-shadow: inset 0 -10px 8px -8px rgba(0, 0, 0, .12);
 `)])])])])]),r("tabs-nav-scroll-wrapper",`
 flex: 1;
 position: relative;
 overflow: hidden;
 `,[r("tabs-nav-y-scroll",`
 height: 100%;
 width: 100%;
 overflow-y: auto; 
 scrollbar-width: none;
 `,[y("&::-webkit-scrollbar, &::-webkit-scrollbar-track-piece, &::-webkit-scrollbar-thumb",`
 width: 0;
 height: 0;
 display: none;
 `)]),y("&::before, &::after",`
 transition: box-shadow .3s var(--n-bezier);
 pointer-events: none;
 content: "";
 position: absolute;
 z-index: 1;
 `),y("&.transition-disabled",[y("&::before, &::after",`
 transition: none;
 `)])]),r("tabs-nav-scroll-content",`
 display: flex;
 position: relative;
 min-width: 100%;
 min-height: 100%;
 width: fit-content;
 box-sizing: border-box;
 `),r("tabs-wrapper",`
 display: inline-flex;
 flex-wrap: nowrap;
 position: relative;
 `),r("tabs-tab-wrapper",`
 display: flex;
 flex-wrap: nowrap;
 flex-shrink: 0;
 flex-grow: 0;
 `),r("tabs-tab",`
 cursor: pointer;
 white-space: nowrap;
 flex-wrap: nowrap;
 display: inline-flex;
 align-items: center;
 color: var(--n-tab-text-color);
 font-size: var(--n-tab-font-size);
 background-clip: padding-box;
 padding: var(--n-tab-padding);
 transition:
 box-shadow .3s var(--n-bezier),
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[l("disabled",{cursor:"not-allowed"}),P("close",`
 margin-inline-start: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `),P("label",`
 display: flex;
 align-items: center;
 z-index: 1;
 `)]),r("tabs-bar",`
 position: absolute;
 bottom: 0;
 height: 2px;
 border-radius: 1px;
 background-color: var(--n-bar-color);
 transition:
 left .2s var(--n-bezier),
 max-width .2s var(--n-bezier),
 opacity .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 `,[y("&.transition-disabled",`
 transition: none;
 `),l("disabled",`
 background-color: var(--n-tab-text-color-disabled)
 `)]),r("tabs-pane-wrapper",`
 position: relative;
 overflow: hidden;
 transition: max-height .2s var(--n-bezier);
 `),r("tab-pane",`
 color: var(--n-pane-text-color);
 width: 100%;
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 opacity .2s var(--n-bezier);
 left: 0;
 right: 0;
 top: 0;
 `,[y("&.next-transition-leave-active, &.prev-transition-leave-active, &.next-transition-enter-active, &.prev-transition-enter-active",`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 transform .2s var(--n-bezier),
 opacity .2s var(--n-bezier);
 `),y("&.next-transition-leave-active, &.prev-transition-leave-active",`
 position: absolute;
 `),y("&.next-transition-enter-from, &.prev-transition-leave-to",`
 transform: translateX(32px);
 opacity: 0;
 `),y("&.next-transition-leave-to, &.prev-transition-enter-from",`
 transform: translateX(-32px);
 opacity: 0;
 `),y("&.next-transition-leave-from, &.next-transition-enter-to, &.prev-transition-leave-from, &.prev-transition-enter-to",`
 transform: translateX(0);
 opacity: 1;
 `)]),r("tabs-tab-pad",`
 box-sizing: border-box;
 width: var(--n-tab-gap);
 flex-grow: 0;
 flex-shrink: 0;
 `),l("line-type, bar-type",[r("tabs-tab",`
 font-weight: var(--n-tab-font-weight);
 box-sizing: border-box;
 vertical-align: bottom;
 `,[y("&:hover",{color:"var(--n-tab-text-color-hover)"}),l("active",`
 color: var(--n-tab-text-color-active);
 font-weight: var(--n-tab-font-weight-active);
 `),l("disabled",{color:"var(--n-tab-text-color-disabled)"})])]),r("tabs-nav",[P("prefix, suffix",`
 border-color: var(--n-tab-border-color);
 `),r("tabs-nav-scroll-content",`
 border-color: var(--n-tab-border-color);
 `),l("line-type",[l("top",[P("prefix, suffix",`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),r("tabs-nav-scroll-content",`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),r("tabs-bar",`
 bottom: -1px;
 `)]),l("left",[P("prefix, suffix",`
 border-right: 1px solid var(--n-tab-border-color);
 `),r("tabs-nav-scroll-content",`
 border-right: 1px solid var(--n-tab-border-color);
 `),r("tabs-bar",`
 right: -1px;
 `)]),l("right",[P("prefix, suffix",`
 border-left: 1px solid var(--n-tab-border-color);
 `),r("tabs-nav-scroll-content",`
 border-left: 1px solid var(--n-tab-border-color);
 `),r("tabs-bar",`
 left: -1px;
 `)]),l("bottom",[P("prefix, suffix",`
 border-top: 1px solid var(--n-tab-border-color);
 `),r("tabs-nav-scroll-content",`
 border-top: 1px solid var(--n-tab-border-color);
 `),r("tabs-bar",`
 top: -1px;
 `)]),P("prefix, suffix",`
 transition: border-color .3s var(--n-bezier);
 `),r("tabs-nav-scroll-content",`
 transition: border-color .3s var(--n-bezier);
 `),r("tabs-bar",`
 border-radius: 0;
 `)]),l("card-type",[P("prefix, suffix",`
 transition: border-color .3s var(--n-bezier);
 `),r("tabs-pad",`
 flex-grow: 1;
 transition: border-color .3s var(--n-bezier);
 `),r("tabs-tab-pad",`
 transition: border-color .3s var(--n-bezier);
 `),r("tabs-tab",`
 font-weight: var(--n-tab-font-weight);
 border: 1px solid var(--n-tab-border-color);
 background-color: var(--n-tab-color);
 box-sizing: border-box;
 position: relative;
 vertical-align: bottom;
 display: flex;
 justify-content: space-between;
 font-size: var(--n-tab-font-size);
 color: var(--n-tab-text-color);
 `,[l("addable",`
 padding-left: 8px;
 padding-right: 8px;
 font-size: 16px;
 justify-content: center;
 `,[P("height-placeholder",`
 width: 0;
 font-size: var(--n-tab-font-size);
 `),Mt("disabled",[y("&:hover",`
 color: var(--n-tab-text-color-hover);
 `)])]),l("closable","padding-inline-end: 8px;"),l("active",`
 background-color: #0000;
 font-weight: var(--n-tab-font-weight-active);
 color: var(--n-tab-text-color-active);
 `),l("disabled","color: var(--n-tab-text-color-disabled);")])]),l("left, right",`
 flex-direction: column; 
 `,[P("prefix, suffix",`
 padding: var(--n-tab-padding-vertical);
 `),r("tabs-wrapper",`
 flex-direction: column;
 `),r("tabs-tab-wrapper",`
 flex-direction: column;
 `,[r("tabs-tab-pad",`
 height: var(--n-tab-gap-vertical);
 width: 100%;
 `)])]),l("top",[l("card-type",[r("tabs-scroll-padding","border-bottom: 1px solid var(--n-tab-border-color);"),P("prefix, suffix",`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),r("tabs-tab",`
 border-top-left-radius: var(--n-tab-border-radius);
 border-top-right-radius: var(--n-tab-border-radius);
 `,[l("active",`
 border-bottom: 1px solid #0000;
 `)]),r("tabs-tab-pad",`
 border-bottom: 1px solid var(--n-tab-border-color);
 `),r("tabs-pad",`
 border-bottom: 1px solid var(--n-tab-border-color);
 `)])]),l("left",[l("card-type",[r("tabs-scroll-padding","border-right: 1px solid var(--n-tab-border-color);"),P("prefix, suffix",`
 border-right: 1px solid var(--n-tab-border-color);
 `),r("tabs-tab",`
 border-top-left-radius: var(--n-tab-border-radius);
 border-bottom-left-radius: var(--n-tab-border-radius);
 `,[l("active",`
 border-right: 1px solid #0000;
 `)]),r("tabs-tab-pad",`
 border-right: 1px solid var(--n-tab-border-color);
 `),r("tabs-pad",`
 border-right: 1px solid var(--n-tab-border-color);
 `)])]),l("right",[l("card-type",[r("tabs-scroll-padding","border-left: 1px solid var(--n-tab-border-color);"),P("prefix, suffix",`
 border-left: 1px solid var(--n-tab-border-color);
 `),r("tabs-tab",`
 border-top-right-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[l("active",`
 border-left: 1px solid #0000;
 `)]),r("tabs-tab-pad",`
 border-left: 1px solid var(--n-tab-border-color);
 `),r("tabs-pad",`
 border-left: 1px solid var(--n-tab-border-color);
 `)])]),l("bottom",[l("card-type",[r("tabs-scroll-padding","border-top: 1px solid var(--n-tab-border-color);"),P("prefix, suffix",`
 border-top: 1px solid var(--n-tab-border-color);
 `),r("tabs-tab",`
 border-bottom-left-radius: var(--n-tab-border-radius);
 border-bottom-right-radius: var(--n-tab-border-radius);
 `,[l("active",`
 border-top: 1px solid #0000;
 `)]),r("tabs-tab-pad",`
 border-top: 1px solid var(--n-tab-border-color);
 `),r("tabs-pad",`
 border-top: 1px solid var(--n-tab-border-color);
 `)])])]),r("tabs-scroll-button",[l("start",`
 padding-left: 10px;
 padding-right: 6px;
 `),l("end",`
 padding-right: 10px;
 padding-left: 6px;
 `),l("up",`
 padding-bottom: 10px;
 `),l("down",`
 padding-top: 10px;
 `)])]),Fe=ie({name:"TabsButton",props:{type:{type:String,default:"next"},mergedClsPrefix:{type:String,required:!0},vertical:Boolean,disabled:Boolean,rtl:Boolean,theme:Object,themeOverrides:Object,onClick:Function},setup(e){return{handleClick:()=>{e.disabled||e.onClick?.(e.type)}}},render(){const{mergedClsPrefix:e,disabled:o,type:i,vertical:f,rtl:c,theme:R,themeOverrides:v,handleClick:b}=this,h=i==="next",m=f?h:c?!h:h;return s(),_(Dt,{text:!0,disabled:o,size:"small",theme:R,themeOverrides:v,onClick:b,class:S([`${e}-tabs-scroll-button`,!f&&i==="prev"&&`${e}-tabs-scroll-button--start`,!f&&i==="next"&&`${e}-tabs-scroll-button--end`,f&&i==="prev"&&`${e}-tabs-scroll-button--up`,f&&i==="next"&&`${e}-tabs-scroll-button--down`])},{icon:()=>(s(),_(Ve,{clsPrefix:e,style:re(f?{transform:"rotate(90deg)"}:void 0)},{default:()=>m?(s(),_(Nt,{key:1})):(s(),_(ya,{key:2}))},1032,["clsPrefix","style"]))},1032,["disabled","theme","themeOverrides","onClick","class"])}});const Re=ga,Ta={...Ue.props,value:[String,Number],defaultValue:[String,Number],trigger:{type:String,default:"click"},type:{type:String,default:"bar"},closable:Boolean,justifyContent:String,size:String,placement:{type:String,default:"top"},tabStyle:[String,Object],tabClass:String,addTabStyle:[String,Object],addTabClass:String,barWidth:Number,paneClass:String,paneStyle:[String,Object],paneWrapperClass:String,paneWrapperStyle:[String,Object],addable:[Boolean,Object],tabsPadding:{type:Number,default:0},animated:Boolean,onBeforeLeave:Function,onAdd:Function,"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onClose:[Function,Array],labelSize:String,activeName:[String,Number],onActiveNameChange:[Function,Array],showScrollButton:Boolean,centerActiveTab:Boolean};var ka=ie({name:"Tabs",props:Ta,slots:Object,setup(e,{slots:o}){const{mergedClsPrefixRef:i,inlineThemeDisabled:f,mergedComponentPropsRef:c,mergedRtlRef:R}=Vt(e),v=Ut("Tabs",R,i),b=ae(()=>{const{placement:t}=e;return t==="start"?v?.value?"right":"left":t==="end"?v?.value?"left":"right":t}),h=Ue("Tabs","-tabs",Ra,qt,e,i),m=I(null),O=I(null),B=I(null),A=I(null),j=I(null),L=I(null),z=I(null),M=I(!0),W=I(!0),J=Ae(e,["labelSize","size"]),Z=ae(()=>{if(J.value)return J.value;const t=c?.value?.Tabs?.size;return t||"medium"}),U=Ae(e,["activeName","value"]),D=I(U.value??e.defaultValue??(o.default?Ce(o.default())[0]?.props?.name:null)),u=Xt(U,D),$={id:0},N=ae(()=>{if(!(!e.justifyContent||e.type==="card"))return{display:"flex",justifyContent:e.justifyContent}});ne(u,()=>{$.id=0,E(),oe(()=>{he()})});function H(){const{value:t}=u;return t===null?null:m.value?.querySelector(`[data-name="${t}"]`)}function se(t){if(e.type==="card")return;const{value:a}=B;if(!a)return;const n=a.style.opacity==="0";if(t){const d=`${i.value}-tabs-bar--disabled`,{barWidth:x}=e,T=b.value;if(t.dataset.disabled==="true"?a.classList.add(d):a.classList.remove(d),["top","bottom"].includes(T)){if(C(["top","maxHeight","height"]),typeof x=="number"&&t.offsetWidth>=x){const w=Math.floor((t.offsetWidth-x)/2)+t.offsetLeft;a.style.left=`${w}px`,a.style.maxWidth=`${x}px`}else a.style.left=`${t.offsetLeft}px`,a.style.maxWidth=`${t.offsetWidth}px`;a.style.width="8192px",n&&(a.style.transition="none"),a.offsetWidth,n&&(a.style.transition="",a.style.opacity="1")}else{if(C(["left","maxWidth","width"]),typeof x=="number"&&t.offsetHeight>=x){const w=Math.floor((t.offsetHeight-x)/2)+t.offsetTop;a.style.top=`${w}px`,a.style.maxHeight=`${x}px`}else a.style.top=`${t.offsetTop}px`,a.style.maxHeight=`${t.offsetHeight}px`;a.style.height="8192px",n&&(a.style.transition="none"),a.offsetHeight,n&&(a.style.transition="",a.style.opacity="1")}}}function V(){if(e.type==="card")return;const{value:t}=B;t&&(t.style.opacity="0")}function C(t){const{value:a}=B;if(a)for(const n of t)a.style[n]=""}function E(){if(e.type==="card")return;const t=H();t?se(t):V()}function Q(t,a,n,d){const x=t.getBoundingClientRect(),T=a.getBoundingClientRect(),w=n?"left":"top",k=n?"right":"bottom";let X=0;d?X=(T[w]+T[k])/2-(x[w]+x[k])/2:T[w]<x[w]?X=T[w]-x[w]:T[k]>x[k]&&(X=T[k]-x[k]),X!==0&&t.scrollBy({[w]:X,behavior:"smooth"})}function he(){const t=["top","bottom"].includes(b.value),a=H();if(a)if(t){const n=L.value?.$el;if(!n)return;Q(n,a,t,e.centerActiveTab)}else{const{value:n}=z;if(!n)return;Q(n,a,t,e.centerActiveTab)}}const le=I(null);let ge=0,Y=null;function Ge(t){const a=le.value;if(a){ge=t.getBoundingClientRect().height;const n=`${ge}px`,d=()=>{a.style.height=n,a.style.maxHeight=n};Y?(d(),Y(),Y=null):Y=d}}function Ke(t){const a=le.value;if(a){const n=t.getBoundingClientRect().height,d=()=>{document.body.offsetHeight,a.style.maxHeight=`${n}px`,a.style.height=`${Math.max(ge,n)}px`};Y?(Y(),Y=null,d()):Y=d}}function Je(){const t=le.value;if(t){t.style.maxHeight="",t.style.height="";const{paneWrapperStyle:a}=e;if(typeof a=="string")t.style.cssText=a;else if(a){const{maxHeight:n,height:d}=a;n!==void 0&&(t.style.maxHeight=n),d!==void 0&&(t.style.height=d)}}}const $e={value:[]},ke=I("next");function Ye(t){const a=u.value;let n="next";for(const d of $e.value){if(d===a)break;if(d===t){n="prev";break}}ke.value=n,qe(t)}function qe(t){const{onActiveNameChange:a,onUpdateValue:n,"onUpdate:value":d}=e;a&&ue(a,t),n&&ue(n,t),d&&ue(d,t),D.value=t}function Ze(t){const{onClose:a}=e;a&&ue(a,t)}function Qe(t){if(["top","bottom"].includes(b.value)){const{value:a}=L;if(!a)return;const n=a.$el;if(!n)return;const d=n.offsetWidth,x=!!v?.value,T=t==="next"?d:-d;n.scrollBy({left:x?-T:T,behavior:"smooth"})}else{const{value:a}=z;if(!a)return;const n=a.offsetHeight,d=t==="next"?a.scrollTop+n:a.scrollTop-n;a.scrollTo({top:d,left:0,behavior:"smooth"})}}let me=!0;function xe(){const{value:t}=B;if(!t)return;me&&(me=!1);const a="transition-disabled";t.classList.add(a),E(),t.classList.remove(a)}const ee=I(null);function de({transitionDisabled:t}){const a=m.value;if(!a)return;t&&a.classList.add("transition-disabled");const n=H();n&&ee.value&&(ee.value.style.width=`${n.offsetWidth}px`,ee.value.style.height=`${n.offsetHeight}px`,ee.value.style.transform=`translate(${n.offsetLeft}px, ${n.offsetTop}px)`,t&&ee.value.offsetWidth),t&&a.classList.remove("transition-disabled")}ne([u],()=>{e.type==="segment"&&oe(()=>{de({transitionDisabled:!1})})}),Gt(()=>{e.type==="segment"&&de({transitionDisabled:!0})});let Pe=0;function et(t){if(t.contentRect.width===0&&t.contentRect.height===0||Pe===t.contentRect.width)return;Pe=t.contentRect.width;const{type:a}=e;(a==="line"||a==="bar")&&(me||e.justifyContent?.startsWith("space"))&&xe(),a!=="segment"&&ce(Le())}const tt=Re(et,64);function Be(){const{type:t}=e;t==="line"||t==="bar"?xe():t==="segment"&&de({transitionDisabled:!0})}ne([()=>e.justifyContent,()=>e.size],()=>{oe(()=>{(e.type==="line"||e.type==="bar")&&xe()})}),ne([b,()=>v?.value],()=>{oe(()=>{Be(),ce(Le(),{instantly:!0})})}),ne(()=>e.type,()=>{oe(()=>{const t=O.value;t&&(t.classList.add("transition-disabled"),Be(),t.offsetWidth,t.classList.remove("transition-disabled"))})});const te=I(!1);function at(t){const{target:a,contentRect:{width:n,height:d}}=t,x=a.parentElement.parentElement.offsetWidth,T=a.parentElement.parentElement.offsetHeight,w=b.value;if(!te.value)w==="top"||w==="bottom"?x<n&&(te.value=!0):T<d&&(te.value=!0);else{const{value:k}=j;if(!k)return;w==="top"||w==="bottom"?x-n>k.$el.offsetWidth&&(te.value=!1):T-d>k.$el.offsetHeight&&(te.value=!1)}ce(L.value?.$el||null)}const rt=Re(at,64);function nt(){const{onAdd:t}=e;t&&t()}const ye=I(!1);function Le(){const t=b.value;return(t==="top"||t==="bottom"?L.value?.$el:z.value)||null}function ce(t,a={instantly:!1}){if(!t)return;const n=a.instantly?A.value:null;n&&n.classList.add("transition-disabled");const d=1,x=b.value;if(x==="top"||x==="bottom"){const{scrollLeft:T,scrollWidth:w,offsetWidth:k}=t,X=Math.abs(T);M.value=X<=d,W.value=X+k>=w-d,ye.value=k<w-d}else{const{scrollTop:T,scrollHeight:w,offsetHeight:k}=t;M.value=T<=d,W.value=T+k>=w-d,ye.value=k<w-d}n&&(n.offsetWidth,n.classList.remove("transition-disabled"))}const ot=Re(t=>{ce(t.target)},64);ta(Xe,{triggerRef:K(e,"trigger"),tabStyleRef:K(e,"tabStyle"),tabClassRef:K(e,"tabClass"),addTabStyleRef:K(e,"addTabStyle"),addTabClassRef:K(e,"addTabClass"),paneClassRef:K(e,"paneClass"),paneStyleRef:K(e,"paneStyle"),mergedClsPrefixRef:i,typeRef:K(e,"type"),closableRef:K(e,"closable"),valueRef:u,tabChangeIdRef:$,onBeforeLeaveRef:K(e,"onBeforeLeave"),activateTab:Ye,handleClose:Ze,handleAdd:nt}),Kt(()=>{E(),he()}),Jt(()=>{const{value:t}=A;if(!t)return;const{value:a}=i,n=`${a}-tabs-nav-scroll-wrapper--shadow-start`,d=`${a}-tabs-nav-scroll-wrapper--shadow-end`;M.value?t.classList.remove(n):t.classList.add(n),W.value?t.classList.remove(d):t.classList.add(d)});const it={syncBarPosition:()=>{E()},scrollToCurrentTab:()=>{he()}},st=()=>{de({transitionDisabled:!0})},We=ae(()=>{const{value:t}=Z,{type:a}=e,n=`${t}${{card:"Card",bar:"Bar",line:"Line",segment:"Segment"}[a]}`,{self:{barColor:d,closeIconColor:x,closeIconColorHover:T,closeIconColorPressed:w,tabColor:k,tabBorderColor:X,paneTextColor:lt,tabFontWeight:dt,tabBorderRadius:ct,tabFontWeightActive:bt,colorSegment:ft,fontWeightStrong:ut,tabColorSegment:pt,closeSize:vt,closeIconSize:ht,closeColorHover:gt,closeColorPressed:mt,closeBorderRadius:xt,[G("panePadding",t)]:be,[G("tabPadding",n)]:yt,[G("tabPaddingVertical",n)]:Ct,[G("tabGap",n)]:wt,[G("tabGap",`${n}Vertical`)]:St,[G("tabTextColor",a)]:Rt,[G("tabTextColorActive",a)]:Tt,[G("tabTextColorHover",a)]:zt,[G("tabTextColorDisabled",a)]:$t,[G("tabFontSize",t)]:kt},common:{cubicBezierEaseInOut:Pt}}=h.value;return{"--n-bezier":Pt,"--n-color-segment":ft,"--n-bar-color":d,"--n-tab-font-size":kt,"--n-tab-text-color":Rt,"--n-tab-text-color-active":Tt,"--n-tab-text-color-disabled":$t,"--n-tab-text-color-hover":zt,"--n-pane-text-color":lt,"--n-tab-border-color":X,"--n-tab-border-radius":ct,"--n-close-size":vt,"--n-close-icon-size":ht,"--n-close-color-hover":gt,"--n-close-color-pressed":mt,"--n-close-border-radius":xt,"--n-close-icon-color":x,"--n-close-icon-color-hover":T,"--n-close-icon-color-pressed":w,"--n-tab-color":k,"--n-tab-font-weight":dt,"--n-tab-font-weight-active":bt,"--n-tab-padding":yt,"--n-tab-padding-vertical":Ct,"--n-tab-gap":wt,"--n-tab-gap-vertical":St,"--n-pane-padding-left":fe(be,"left"),"--n-pane-padding-right":fe(be,"right"),"--n-pane-padding-top":fe(be,"top"),"--n-pane-padding-bottom":fe(be,"bottom"),"--n-font-weight-strong":ut,"--n-tab-color-segment":pt}}),Ee=f?Yt("tabs",ae(()=>`${Z.value[0]}${e.type[0]}`),We,e):void 0;return{mergedClsPrefix:i,mergedValue:u,renderedNames:new Set,segmentCapsuleElRef:ee,tabsPaneWrapperRef:le,tabsElRef:m,selfElRef:O,barElRef:B,addTabInstRef:j,xScrollInstRef:L,scrollWrapperElRef:A,addTabFixed:te,tabWrapperStyle:N,handleNavResize:tt,mergedSize:Z,handleScroll:ot,handleTabsResize:rt,cssVars:f?void 0:We,themeClass:Ee?.themeClass,animationDirection:ke,renderNameListRef:$e,yScrollElRef:z,handleSegmentResize:st,onAnimationBeforeLeave:Ge,onAnimationEnter:Ke,onAnimationAfterEnter:Je,onRender:Ee?.onRender,startReachedRef:M,endReachedRef:W,isOverflow:ye,handleButtonClick:Qe,mergedTheme:h,rtlEnabled:v,mergedPlacement:b,...it}},render(){const{mergedClsPrefix:e,type:o,mergedPlacement:i,addTabFixed:f,addable:c,mergedSize:R,renderNameListRef:v,onRender:b,paneWrapperClass:h,paneWrapperStyle:m,startReachedRef:O,endReachedRef:B,isOverflow:A,showScrollButton:j,handleButtonClick:L,mergedTheme:z,rtlEnabled:M,$slots:{default:W,prefix:J,suffix:Z}}=this;b?.();const U=W?Ce(W()).filter(C=>C.type.__TAB_PANE__===!0):[],D=W?Ce(W()).filter(C=>C.type.__TAB__===!0):[],u=!D.length,$=o==="card",N=o==="segment",H=!$&&!N&&this.justifyContent;v.value=[];const se=()=>{const C=(s(),p("div",{style:re(this.tabWrapperStyle),class:S(`${e}-tabs-wrapper`)},[H?g(()=>null):(s(),p("div",{key:1,class:S(`${e}-tabs-scroll-padding`),style:re(i==="top"||i==="bottom"?{width:`${this.tabsPadding}px`}:{height:`${this.tabsPadding}px`})},null,6)),u?(s(),p(F,{key:2},[g(()=>U.map((E,Q)=>(v.value.push(E.props.name),Te((s(),_(ze,ve(E.props,{internalCreatedByPane:!0,internalLeftPadded:Q!==0&&(!H||H==="center"||H==="start"||H==="end")}),Oe(E.children?{default:E.children.tab}:void 0),1040,["internalLeftPadded"]))))))],64)):(s(),p(F,{key:3},[g(()=>D.map((E,Q)=>(v.value.push(E.props.name),Te(Q!==0&&!H?Ne(E):E))))],64)),!f&&c&&$?(s(),p(F,{key:4},[g(()=>De(c,(u?U.length:D.length)!==0))],64)):g(()=>null),H?g(()=>null):(s(),p("div",{key:7,class:S(`${e}-tabs-scroll-padding`),style:re({width:`${this.tabsPadding}px`})},null,6)),$?g(()=>null):(s(),p("div",{key:9,ref:"barElRef",class:S(`${e}-tabs-bar`)},null,2))],6));return s(),p("div",{ref:"tabsElRef",class:S(`${e}-tabs-nav-scroll-content`)},[$&&c?(s(),_(we,{key:0,onResize:this.handleTabsResize},{default:()=>C},1032,["onResize"])):(s(),p(F,{key:1},[g(()=>C)],64)),$?(s(),p("div",{key:2,class:S(`${e}-tabs-pad`)},null,2)):g(()=>null)],2)},V=N?"top":i;return s(),p("div",{ref:"selfElRef",class:S([`${e}-tabs`,this.themeClass,`${e}-tabs--${o}-type`,`${e}-tabs--${R}-size`,H&&`${e}-tabs--flex`,`${e}-tabs--${V}`,M&&`${e}-tabs--rtl`]),style:re(this.cssVars)},[q("div",{class:S([`${e}-tabs-nav--${o}-type`,`${e}-tabs-nav--${V}`,`${e}-tabs-nav`])},[g(()=>Ie(J,C=>C&&(s(),p("div",{class:S(`${e}-tabs-nav__prefix`)},[g(()=>C)],2)))),N?(s(),_(we,{key:0,onResize:this.handleSegmentResize},{default:()=>(s(),p("div",{class:S(`${e}-tabs-rail`),ref:"tabsElRef"},[q("div",{class:S(`${e}-tabs-capsule`),ref:"segmentCapsuleElRef"},[q("div",{class:S(`${e}-tabs-wrapper`)},[q("div",{class:S(`${e}-tabs-tab`)},null,2)],2)],2),u?(s(),p(F,{key:0},[g(()=>U.map((C,E)=>(v.value.push(C.props.name),s(),_(ze,ve(C.props,{internalCreatedByPane:!0,internalLeftPadded:E!==0}),Oe(C.children?{default:C.children.tab}:void 0),1040,["internalLeftPadded"]))))],64)):(s(),p(F,{key:1},[g(()=>D.map((C,E)=>(v.value.push(C.props.name),E===0?C:Ne(C))))],64))],2))},1032,["onResize"])):(s(),p(F,{key:1},[g(()=>j&&A&&(s(),_(Fe,{mergedClsPrefix:e,type:"prev",vertical:V==="left"||V==="right",disabled:O,rtl:!!M,theme:z.peers.Button,themeOverrides:z.peerOverrides.Button,onClick:L},null,8,["mergedClsPrefix","vertical","disabled","rtl","theme","themeOverrides","onClick"]))),(s(),_(we,{onResize:this.handleNavResize},{default:()=>(s(),p("div",{class:S(`${e}-tabs-nav-scroll-wrapper`),ref:"scrollWrapperElRef"},[["top","bottom"].includes(V)?(s(),_(xa,{key:0,ref:"xScrollInstRef",onScroll:this.handleScroll},{default:se},1032,["onScroll"])):(s(),p("div",{key:1,class:S(`${e}-tabs-nav-y-scroll`),onScroll:this.handleScroll,ref:"yScrollElRef"},[g(()=>se())],42,["onScroll"]))],2))},1032,["onResize"])),g(()=>j&&A&&(s(),_(Fe,{mergedClsPrefix:e,type:"next",vertical:V==="left"||V==="right",disabled:B,rtl:!!M,theme:z.peers.Button,themeOverrides:z.peerOverrides.Button,onClick:L},null,8,["mergedClsPrefix","vertical","disabled","rtl","theme","themeOverrides","onClick"])))],64)),f&&c&&$?(s(),p(F,{key:2},[g(()=>De(c,!0))],64)):g(()=>null),g(()=>Ie(Z,C=>C&&(s(),p("div",{class:S(`${e}-tabs-nav__suffix`)},[g(()=>C)],2))))],2),g(()=>u&&(this.animated&&(V==="top"||V==="bottom")?(s(),p("div",{key:1,ref:"tabsPaneWrapperRef",style:re(m),class:S([`${e}-tabs-pane-wrapper`,h])},[g(()=>Me(U,this.mergedValue,this.renderedNames,this.onAnimationBeforeLeave,this.onAnimationEnter,this.onAnimationAfterEnter,this.animationDirection))],6)):Me(U,this.mergedValue,this.renderedNames)))],6)}});function Me(e,o,i,f,c,R,v){const b=[];return e.forEach(h=>{const{name:m,displayDirective:O,"display-directive":B}=h.props,A=L=>O===L||B===L,j=o===m;if(h.key!==void 0&&(h.key=m),j||A("show")||A("show:lazy")&&i.has(m)){i.has(m)||i.add(m);const L=!A("if");b.push(L?Zt(h,[[Qt,j]]):h)}}),v?(s(),_(ea,{name:`${v}-transition`,onBeforeLeave:f,onEnter:c,onAfterEnter:R},{default:()=>b},1032,["name","onBeforeLeave","onEnter","onAfterEnter"])):b}function De(e,o){return s(),_(ze,{ref:"addTabInstRef",key:"__addable",name:"__addable",internalCreatedByPane:!0,internalAddable:!0,internalLeftPadded:o,disabled:typeof e=="object"&&e.disabled},null,8,["internalLeftPadded","disabled"])}function Ne(e){const o=aa(e);return o.props?o.props.internalLeftPadded=!0:o.props={internalLeftPadded:!0},o}function Te(e){return Array.isArray(e.dynamicProps)?e.dynamicProps.includes("internalLeftPadded")||e.dynamicProps.push("internalLeftPadded"):e.dynamicProps=["internalLeftPadded"],e}export{ka as T,ze as a};
