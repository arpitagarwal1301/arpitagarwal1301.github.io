/** Shared GLSL. `key()` places one keycap; `mirror()` is what a surface reflects of the standing screen. */
export const MIRROR = `uniform sampler2D uSim,uR1,uR2;uniform vec2 uG,uDs;uniform vec3 uDu,uDn,uGlow,uBg;uniform float uDz,uLum,uY0,uFar;
vec2 grad(vec2 u){vec2 e=1.6/(uG*2.);vec2 a=vec2(texture2D(uSim,u+vec2(e.x,0.)).r-texture2D(uSim,u-vec2(e.x,0.)).r,texture2D(uSim,u+vec2(0.,e.y)).r-texture2D(uSim,u-vec2(0.,e.y)).r);e*=2.2;vec2 b=vec2(texture2D(uSim,u+vec2(e.x,0.)).r-texture2D(uSim,u-vec2(e.x,0.)).r,texture2D(uSim,u+vec2(0.,e.y)).r-texture2D(uSim,u-vec2(0.,e.y)).r);return a*.5+b*.5;}
vec3 mirror(vec3 P,vec3 N,vec3 V,float rough){vec3 R=reflect(-V,N);float dn=dot(R,uDn);if(dn>-.02)return vec3(0.);vec3 O=vec3(0.,uY0,uDz);float t=dot(O-P,uDn)/dn;if(t<0.)return vec3(0.);vec3 h=P+R*t-O;vec2 u=vec2(h.x/uDs.x+.5,dot(h,uDu)/uDs.y);float b=.012+t*.0045*rough;vec2 m=smoothstep(vec2(-b),vec2(b),u)*smoothstep(vec2(-b),vec2(b),1.-u);return mix(texture2D(uR1,u).rgb,texture2D(uR2,u).rgb,clamp(t*.03*rough,0.,.85))*m.x*m.y*uLum;}
float haze(vec2 c){vec2 q=abs(c)/(uG*.5);return max(smoothstep(.7,.99,max(q.x,q.y)),uFar*smoothstep(uY0+3.,uG.y*.5-2.,c.y));}`;

export const VERT = `attribute vec3 aPerm;attribute vec2 aCell;attribute vec4 aRnd;attribute float aTop;
uniform float uQ,uNA,uNB,uScr,uLock,uT,uIdle,uDip,uY0;uniform vec2 uO,uG,uS,uDs;uniform sampler2D uSim,uMA,uMB;
varying vec3 vP,vN;varying vec2 vCell,vLeg,vSl;varying float vTop,vLz,vTone,vGlow,vJit,vGl,vPress,vAir,vNear,vWave,vLk;
vec3 kP,kN;
vec3 rot(vec3 p,vec3 a,float t){return p*cos(t)+cross(a,p)*sin(t)+a*dot(a,p)*(1.-cos(t));}
float swell(vec2 c){return sin(c.x*.16+uT*.7)*sin(c.y*.21-uT*.5)*.34+sin((c.x+c.y)*.09-uT*.9)*.22+sin(c.y*.42+c.x*.07+uT*1.5)*.07;}
void key(){vec2 c=aCell,hs=uS*.5;float in_=step(abs(c.x),hs.x)*step(abs(c.y),hs.y);vec2 g=(c+hs)/uS;
 float d=clamp(length((c-uO)*vec2(.9,1.15))/72.,0.,1.)*.72+aRnd.x*.05;float q=clamp((uQ-d)/.23,0.,1.);q=q*q*(3.-2.*q);float pr=sin(3.14159*q),sd_=step(.5,q);
 vec2 uv=(c+uG*.5)/uG;vec2 mg=mix(texture2D(uMA,uv).rg,texture2D(uMB,uv).rg,sd_);float mk=mg.r;
 vec4 w=texture2D(uSim,uv);float L=1.-smoothstep(uLock-2.5,uLock,length(c-vec2(0.,uY0)));L*=step(.01,uLock);
 float s=0.;if(in_>.5&&uScr>0.){float o=((1.-g.y)*.78+abs(g.x-.5)*.4)*.62+aRnd.w*.06;s=clamp((uScr-(.68-o))/.32,0.,1.);s=s*s*(3.-2.*s);}
 float a=uIdle*(1.-L*.85),sw=swell(c)*a;vSl=vec2(sw-swell(c+vec2(1.,0.))*a,sw-swell(c+vec2(0.,1.))*a);
 float dip=uDip*exp(-pow((c.y-uY0)/1.7,2.))*smoothstep(uDs.x*.5+2.5,uDs.x*.5-.5,abs(c.x));
 float z=mk*1.25*(1.-pr)-pr*1.45+w.r*(1.-L)+sw*(1.-mk*.6)-dip*1.3-min(w.g,1.)*.42*L;
 vec3 l=position,n=normal,o=vec3(c,z);if(aTop<.5&&l.z<-1.)l.z=mix(-1.8,-.05,smoothstep(0.,.3,s));
 if(s>0.){vec3 ax=normalize(vec3(aRnd.y-25.,aRnd.z*40.-20.,aRnd.w*20.-10.));float t=s*(2.+aRnd.w*5.)+s*uT*(.12+aRnd.z*.3);l=rot(l,ax,t);n=rot(n,ax,t);vec3 f=vec3(aPerm.xy,aPerm.z+sin(uT*.6+aRnd.x*20.)*.8);o=mix(o,f,s);o.z+=sin(3.14159*s)*4.*aRnd.z;}
 kP=o+l;kN=n;vP=kP;vN=n;vCell=c;vLeg=position.xy;vTop=aTop;vLz=position.z;vTone=abs(mix(uNA,uNB,sd_)-mk);vGlow=w.g;vJit=aRnd.z;vGl=aRnd.y;vPress=pr;vAir=s;vNear=mg.g;vWave=abs(w.r)*(1.-L);vLk=L;}`;
