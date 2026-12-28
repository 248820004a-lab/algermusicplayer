import{d as S,a3 as P,C as $,c as E,b as p,a as D,V as v,o,e as r,f as l,S as g,n as s,J as _,bS as H,D as k,u as w,Y as T,$ as I,E as a,dA as M,a7 as L,i as y,bI as N,ch as Z,dB as F}from"./index-hgU-2GTe.js";var O=S({name:"Empty",render(){return(()=>{const e=P("15c1a247ae156450");return e[0]||(e[0]=$("svg",{viewBox:"0 0 28 28",fill:"none",xmlns:"http://www.w3.org/2000/svg"},[$("path",{d:"M26 7.5C26 11.0899 23.0899 14 19.5 14C15.9101 14 13 11.0899 13 7.5C13 3.91015 15.9101 1 19.5 1C23.0899 1 26 3.91015 26 7.5ZM16.8536 4.14645C16.6583 3.95118 16.3417 3.95118 16.1464 4.14645C15.9512 4.34171 15.9512 4.65829 16.1464 4.85355L18.7929 7.5L16.1464 10.1464C15.9512 10.3417 15.9512 10.6583 16.1464 10.8536C16.3417 11.0488 16.6583 11.0488 16.8536 10.8536L19.5 8.20711L22.1464 10.8536C22.3417 11.0488 22.6583 11.0488 22.8536 10.8536C23.0488 10.6583 23.0488 10.3417 22.8536 10.1464L20.2071 7.5L22.8536 4.85355C23.0488 4.65829 23.0488 4.34171 22.8536 4.14645C22.6583 3.95118 22.3417 3.95118 22.1464 4.14645L19.5 6.79289L16.8536 4.14645Z",fill:"currentColor"}),$("path",{d:"M25 22.75V12.5991C24.5572 13.0765 24.053 13.4961 23.5 13.8454V16H17.5L17.3982 16.0068C17.0322 16.0565 16.75 16.3703 16.75 16.75C16.75 18.2688 15.5188 19.5 14 19.5C12.4812 19.5 11.25 18.2688 11.25 16.75L11.2432 16.6482C11.1935 16.2822 10.8797 16 10.5 16H4.5V7.25C4.5 6.2835 5.2835 5.5 6.25 5.5H12.2696C12.4146 4.97463 12.6153 4.47237 12.865 4H6.25C4.45507 4 3 5.45507 3 7.25V22.75C3 24.5449 4.45507 26 6.25 26H21.75C23.5449 26 25 24.5449 25 22.75ZM4.5 22.75V17.5H9.81597L9.85751 17.7041C10.2905 19.5919 11.9808 21 14 21L14.215 20.9947C16.2095 20.8953 17.842 19.4209 18.184 17.5H23.5V22.75C23.5 23.7165 22.7165 24.5 21.75 24.5H6.25C5.2835 24.5 4.5 23.7165 4.5 22.75Z",fill:"currentColor"})],-1))})()}}),K=E("empty",`
 display: flex;
 flex-direction: column;
 align-items: center;
 font-size: var(--n-font-size);
`,[p("icon",`
 width: var(--n-icon-size);
 height: var(--n-icon-size);
 font-size: var(--n-icon-size);
 line-height: var(--n-icon-size);
 color: var(--n-icon-color);
 transition:
 color .3s var(--n-bezier);
 `,[D("+",[p("description",`
 margin-top: 8px;
 `)])]),p("description",`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
 `),p("extra",`
 text-align: center;
 transition: color .3s var(--n-bezier);
 margin-top: 12px;
 color: var(--n-extra-text-color);
 `)]);const j={...v.props,description:String,showDescription:{type:Boolean,default:!0},showIcon:{type:Boolean,default:!0},size:{type:String,default:"medium"},renderIcon:Function};var Y=S({name:"Empty",props:j,slots:Object,setup(e){const{mergedClsPrefixRef:t,inlineThemeDisabled:n,mergedComponentPropsRef:d}=w(e),m=v("Empty","-empty",K,M,e,t),{localeRef:u}=T("Empty"),h=a(()=>e.description??d?.value?.Empty?.description),f=a(()=>d?.value?.Empty?.renderIcon||(()=>(o(),_(O)))),C=a(()=>{const{size:i}=e,{common:{cubicBezierEaseInOut:c},self:{[L("iconSize",i)]:b,[L("fontSize",i)]:z,textColor:R,iconColor:B,extraTextColor:V}}=m.value;return{"--n-icon-size":b,"--n-font-size":z,"--n-bezier":c,"--n-text-color":R,"--n-icon-color":B,"--n-extra-text-color":V}}),x=n?I("empty",a(()=>{let i="";const{size:c}=e;return i+=c[0],i}),C,e):void 0;return{mergedClsPrefix:t,mergedRenderIcon:f,localizedDescription:a(()=>h.value||u.value.description),cssVars:n?void 0:C,themeClass:x?.themeClass,onRender:x?.onRender}},render(){const{$slots:e,mergedClsPrefix:t,onRender:n}=this;return n?.(),o(),r("div",{class:l([`${t}-empty`,this.themeClass]),style:k(this.cssVars)},[this.showIcon?(o(),r("div",{key:0,class:l(`${t}-empty__icon`)},[e.icon?(o(),r(g,{key:0},[s(()=>e.icon())],64)):(o(),_(H,{key:1,clsPrefix:t},{default:this.mergedRenderIcon},1032,["clsPrefix"]))],2)):s(()=>null),this.showDescription?(o(),r("div",{key:2,class:l(`${t}-empty__description`)},[e.default?(o(),r(g,{key:0},[s(()=>e.default())],64)):(o(),r(g,{key:1},[s(()=>this.localizedDescription)],64))],2)):s(()=>null),e.extra?(o(),r("div",{key:4,class:l(`${t}-empty__extra`)},[s(()=>e.extra())],2)):s(()=>null)],6)}}),A=E("text",`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
`,[y("strong",`
 font-weight: var(--n-font-weight-strong);
 `),y("italic",{fontStyle:"italic"}),y("underline",{textDecoration:"underline"}),y("code",`
 line-height: 1.4;
 display: inline-block;
 font-family: var(--n-font-famliy-mono);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 box-sizing: border-box;
 padding: .05em .35em 0 .35em;
 border-radius: var(--n-code-border-radius);
 font-size: .9em;
 color: var(--n-code-text-color);
 background-color: var(--n-code-color);
 border: var(--n-code-border);
 `)]);const J={...v.props,code:Boolean,type:{type:String,default:"default"},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}};var q=S({name:"Text",props:J,setup(e){const{mergedClsPrefixRef:t,inlineThemeDisabled:n}=w(e),d=v("Typography","-text",A,F,e,t),m=a(()=>{const{depth:h,type:f}=e,C=f==="default"?h===void 0?"textColor":`textColor${h}Depth`:L("textColor",f),{common:{fontWeightStrong:x,fontFamilyMono:i,cubicBezierEaseInOut:c},self:{codeTextColor:b,codeBorderRadius:z,codeColor:R,codeBorder:B,[C]:V}}=d.value;return{"--n-bezier":c,"--n-text-color":V,"--n-font-weight-strong":x,"--n-font-famliy-mono":i,"--n-code-border-radius":z,"--n-code-text-color":b,"--n-code-color":R,"--n-code-border":B}}),u=n?I("text",a(()=>`${e.type[0]}${e.depth||""}`),m,e):void 0;return{mergedClsPrefix:t,compitableTag:Z(e,["as","tag"]),cssVars:n?void 0:m,themeClass:u?.themeClass,onRender:u?.onRender}},render(){const{mergedClsPrefix:e}=this;this.onRender?.();const t=[`${e}-text`,this.themeClass,{[`${e}-text--code`]:this.code,[`${e}-text--delete`]:this.delete,[`${e}-text--strong`]:this.strong,[`${e}-text--italic`]:this.italic,[`${e}-text--underline`]:this.underline}],n=this.$slots.default?.();return this.code?(o(),r("code",{key:1,class:l(t),style:k(this.cssVars)},[this.delete?(o(),r("del",{key:0},[s(()=>n)])):(o(),r(g,{key:1},[s(()=>n)],64))],6)):this.delete?(o(),r("del",{key:2,class:l(t),style:k(this.cssVars)},[s(()=>n)],6)):N(this.compitableTag||"span",{class:t,style:this.cssVars},n)}});export{Y as E,q as t};
