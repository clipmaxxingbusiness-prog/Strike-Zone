// STRIKE ZONE — how light behaves: the programs that run on the graphics card for walls, people, sky, smoke, glow and the final picture.
// FX is the effects level: 0 phones and weak computers, 1 medium, 2 high, 3 ultra.
'use strict';
const WORLD = { x: 54, y: 12, z: 48 };                             // half-size of the lit volume in x and z, full height in y
const FULLVS = 'out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,1.,1.);}';
// everything that decides how a surface is lit: sun with soft shadows, sky light baked into a 3D grid, lamps, flashes and fires, reflections, haze
const LIGHT = `
uniform vec3 eye,sunD,sunC;uniform sampler2DShadow shS,shD;uniform mat4 mS,mD;uniform sampler3D gi0,gi1,lampT;uniform sampler2D noiseT;uniform vec4 LP[6];uniform vec3 LC[6];uniform vec2 shQ;uniform vec3 skyLo,skyHi,hazeC,hazeS,bounceC,groundC;uniform float fogD,moss,now,wet;
#if FX>1
uniform samplerCube envT;uniform sampler2D histT,histZ;uniform mat4 pvp;uniform vec3 pzp;uniform float histOn;
#endif
const vec3 WS=vec3(${WORLD.x}.,${WORLD.y}.,${WORLD.z}.);
float selfSh=1.,shineK=1.;
vec3 volUV(vec3 p){return vec3((p.x+WS.x)/(2.*WS.x),p.y/WS.y,(p.z+WS.z)/(2.*WS.z));}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
#if FX>0
float pcf(sampler2DShadow s,vec3 q,float r){float a=0.,t=ign(gl_FragCoord.xy)*6.2832;mat2 m=mat2(cos(t),sin(t),-sin(t),cos(t));const int N=FX>1?10:6;for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N),h=float(i)*2.39996;vec2 o=m*vec2(cos(h),sin(h))*sqrt(k)*r;a+=texture(s,vec3(q.xy+o,q.z));}return a/float(N);}
#else
float pcf(sampler2DShadow s,vec3 q,float r){float a=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*r;a+=texture(s,vec3(q.xy+o,q.z));}return a*.25;}
#endif
float shadow(vec3 p,vec3 n){if(shQ.x<=0.)return 1.;float nl=clamp(dot(n,sunD),0.,1.);vec3 o=p+n*(.05+.07*(1.-nl));vec3 q=(mS*vec4(o,1.)).xyz*.5+.5;float s=1.;
 if(all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.))))s=pcf(shS,q-vec3(0.,0.,.0004),1.6*shQ.x);
 if(shQ.y>0.&&s>0.){q=(mD*vec4(p+n*.02,1.)).xyz*.5+.5;if(all(greaterThan(q,vec3(0.)))&&all(lessThan(q,vec3(1.))))s=min(s,pcf(shD,q-vec3(0.,0.,.0012),1.6*shQ.y));}return s;}
vec3 ambient(vec3 p,vec3 gn,vec3 n){vec3 q=volUV(p+gn*.42);vec4 a=texture(gi0,q),b=texture(gi1,q);float w=max(a.a,.04);vec3 L0=a.rgb/w;vec3 L1=b.rgb/w;vec4 l=texture(lampT,q);
 float up=max(dot(L0,vec3(.33)),1e-4);vec3 sky=L0*max(.22,1.+2.*dot(L1/up,n))*.5;return sky+l.rgb*l.rgb*3.2+sunC*bounceC*l.a*(.34-.24*n.y)*.62+vec3(.012,.013,.017);}
vec3 skyCol(vec3 d){float h=max(d.y,0.);vec3 c=mix(skyLo,skyHi,pow(h,.46));float s=max(dot(d,sunD),0.);c+=vec3(1.,.72,.42)*(pow(s,6.)*.16+pow(s,60.)*.30)*min(1.,sunC.r*.5);return c;}
#if FX>1
// follows a reflected ray through the last frame; returns colour and how sure it is
float trT=1e3;
vec4 trace(vec3 p,vec3 R){trT=1e3;float t=.10+.035*ign(gl_FragCoord.xy+7.),hit=0.,lo=0.,hi=0.;vec2 hu=vec2(0.);for(int i=0;i<(FX>2?26:16);i++){if(hit<.5){vec4 c=pvp*vec4(p+R*t,1.);vec2 u=c.xy/c.w*.5+.5;if(c.w>.1&&u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){float z=pzp.x/(pzp.y-textureLod(histZ,u,0.).r*pzp.z),d=c.w-z;if(d>0.&&d<.25+t*.34){hit=1.;hu=u;hi=t;}}if(hit<.5){lo=t;t*=FX>2?1.28:1.48;}}}
 if(hit>.5)for(int i=0;i<5;i++){float m=(lo+hi)*.5;vec4 c=pvp*vec4(p+R*m,1.);vec2 u=c.xy/c.w*.5+.5;float z=pzp.x/(pzp.y-textureLod(histZ,u,0.).r*pzp.z);if(c.w>z){hi=m;hu=u;}else lo=m;}
 if(hit<.5)return vec4(0.);trT=hi;vec2 e=smoothstep(vec2(0.),vec2(.12),hu)*smoothstep(vec2(1.),vec2(.88),hu);return vec4(min(textureLod(histT,hu,0.).rgb,vec3(8.)),e.x*e.y*histOn);}
#endif
vec3 mirror(vec3 p,vec3 R,float rough,float gloss){
#if FX>1
 vec3 c=textureLod(envT,R,rough*5.5).rgb;if(gloss>.5&&rough<.35){vec4 s=trace(p,R);c=mix(c,s.rgb,s.a*smoothstep(.35,.18,rough));}return c;
#else
 float q=texture(noiseT,vec2(atan(R.x,R.z)*.32,R.y*.55)).r,w=texture(noiseT,R.xz/(abs(R.y)+.35)*.09).r;vec3 s=skyCol(R);s=mix(s,skyLo*.9+sunC*.12,smoothstep(.50,.72,w)*.6);vec3 g=mix(groundC*.22,groundC*.62+sunC*.05,smoothstep(.40,.62,q));vec3 m=mix(g,s,smoothstep(-.06,.12+rough*.4,R.y-.22*(q-.35)));return mix(m,mix(groundC*.45,mix(skyLo,skyHi,.45),smoothstep(-.25,.35,R.y)),smoothstep(.15,.6,rough));
#endif
}
vec3 lightUp(vec3 p,vec3 n,vec3 gn,vec3 alb,float rough,float metal,float ao,float gloss){vec3 V=normalize(eye-p);float gs=dot(gn,sunD),nl=max(dot(n,sunD),0.)*smoothstep(-.02,.10,gs),nv=clamp(dot(n,V),.03,1.);float sh=nl>0.?shadow(p,gn)*selfSh:0.;vec3 am=ambient(p,gn,normalize(mix(gn,n,.65)))*ao;
 vec3 dif=alb*(1.-metal),f0=mix(vec3(.04),alb,metal);rough=max(rough,.045);vec3 H=normalize(V+sunD);float a=rough*rough,a2=a*a,nh=max(dot(n,H),0.),vh=max(dot(V,H),0.),d=nh*nh*(a2-1.)+1.,D=a2/(d*d+1e-6),vis=.5/(mix(2.*nl*nv,nl+nv,a)+1e-4);
 vec3 F=f0+(1.-f0)*pow(1.-vh,5.);vec3 c=dif*(sunC*nl*sh+am)+sunC*nl*sh*min(D*vis*.5,14.)*F;
 vec3 R=reflect(-V,n);vec4 r4=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y;vec2 AB=vec2(-1.04,1.04)*a4+r4.zw;vec3 ev=mirror(p,R,rough,gloss);float so=clamp(pow(nv+ao,2.)-1.+ao,0.,1.);
#if FX>1
 float ex=clamp(dot(am,vec3(.6))/max(.05,dot(textureLod(envT,vec3(0.,1.,0.),7.).rgb,vec3(.5))),0.,1.);ev*=mix(1.,ex,.75*smoothstep(.12,.55,rough));
#else
 ev*=dot(am,vec3(.6))+.08*sh;
#endif
 c+=ev*(f0*AB.x+AB.y)*so*shineK;
 for(int i=0;i<6;i++){if(LP[i].w<=0.)continue;vec3 l=LP[i].xyz-p;float dd=dot(l,l),r=LP[i].w;float k=clamp(1.-dd*dd/(r*r*r*r),0.,1.);l=normalize(l);vec3 h=normalize(l+V);float q=max(dot(n,h),0.),e=q*q*(a2-1.)+1.;c+=(dif*max(dot(n,l),.10)+f0*min(a2/(e*e+1e-6)*.5,4.)*max(dot(n,l),0.))*LC[i]*k*k/(1.+dd);}return c;}
vec3 haze(vec3 c,vec3 p){vec3 d=p-eye;float L=length(d);float f=1.-exp(-L*fogD*(1.-.35*clamp(p.y*.06,0.,1.)));d/=L;vec3 k=mix(hazeC,hazeS,pow(max(dot(d,sunD),0.),4.)*.6);return mix(c,k,f*.8);}`;

const WINDV = 'vec3 sway(vec3 p,float m,float t){if(m>14.5&&m<15.5){float a=t*1.5+p.x*.55+p.z*.43;p.x+=(sin(a)+.5*sin(a*2.3+p.y*3.))*.022;p.z+=(cos(a*.83)+.5*sin(a*1.9+p.x*4.))*.018;p.y+=sin(a*1.7+p.z*3.)*.008;}return p;}';
const WORLDVS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;uniform mat4 vp;uniform float now;out vec3 wp;out vec3 vn;out vec3 vc;flat out float ly;invariant gl_Position;${WINDV}
void main(){wp=sway(p,m,now);vn=n;vc=c;ly=m;gl_Position=vp*vec4(wp,1.);}`;
const DEPTHVS = `layout(location=0)in vec3 p;layout(location=3)in float m;uniform mat4 vp;uniform float now;invariant gl_Position;${WINDV}void main(){gl_Position=vp*vec4(sway(p,m,now),1.);}`;
// walls, floors and everything that never moves
const WORLDFS = `in vec3 wp;in vec3 vn;in vec3 vc;flat in float ly;uniform float sc[${NLAY}],dp[${NLAY}];uniform sampler2DArray texA,texN;uniform float rust;out vec4 o;${LIGHT}
bool is(float a){return abs(ly-a)<.5;}
void main(){vec3 T,B,an=abs(vn),dx=dFdx(wp),dy=dFdy(wp);int li=int(ly+.5);float s=1./sc[li];vec2 uv,gx,gy;if(an.y>.6*length(vn)){uv=wp.xz;gx=dx.xz;gy=dy.xz;T=vec3(1,0,0);B=vec3(0,0,1);}else if(an.x>an.z){uv=wp.zy;gx=dx.zy;gy=dy.zy;T=vec3(0,0,1);B=vec3(0,1,0);}else{uv=wp.xy;gx=dx.xy;gy=dy.xy;T=vec3(1,0,0);B=vec3(0,1,0);}uv*=s;gx*=s;gy*=s;
 bool wat=is(21.),leaf=is(15.);vec3 toE=eye-wp;float dist=length(toE);vec3 gn=normalize(vn);if(ly>10.5&&dot(gn,toE)<0.&&(leaf||is(11.)||is(14.)||ly>13.5))gn=-gn;vec4 a,b;float L=ly;
#if FX>1
 if(dp[li]>0.&&dist<20.){vec3 V=toE/dist;float vz=max(abs(dot(V,gn)),.25),fd=1.-smoothstep(11.,20.,dist);vec2 dir=-vec2(dot(V,T),dot(V,B))/vz*dp[li]*s*fd;const int N=FX>2?20:12;vec2 du=dir/float(N);float ls=1./float(N),z=0.;vec2 q=uv;float h=1.-textureGrad(texA,vec3(q,L),gx,gy).a,hp=h;for(int i=0;i<N;i++){if(z<h){q+=du;z+=ls;hp=h;h=1.-textureGrad(texA,vec3(q,L),gx,gy).a;}}
  float w=clamp((z-h)/max(1e-4,(z-h)+(hp-z+ls)),0.,1.);uv=mix(q,q-du,w);
  if(dot(gn,sunD)>.02){float h0=textureGrad(texA,vec3(uv,L),gx,gy).a,m=0.;vec2 ld=vec2(dot(sunD,T),dot(sunD,B))/max(dot(sunD,gn),.22)*dp[li]*s;for(int i=1;i<=(FX>2?6:4);i++){float k=float(i)/(FX>2?6.:4.)*.75;m=max(m,(textureGrad(texA,vec3(uv+ld*k,L),gx,gy).a-h0-k)*5./(.3+k));}selfSh=mix(1.,1.-clamp(m,0.,.85),fd);}}
#endif
 vec2 tuv=uv;if(wat)tuv+=vec2(now*.011,now*.007);
#if FX>0
 // break up the repeating pattern on loose ground, concrete and asphalt
 if(is(4.)||is(7.)||is(18.)||is(24.)||is(26.)||is(20.)||is(1.)||is(2.)){float k=texture(noiseT,uv*(ly<2.5?.09:.13)+.37*ly).r*(ly<2.5?6.:9.),i0=floor(k),f=k-i0;vec2 oa=fract(sin(vec2(3.,7.)*i0)*43.),ob=fract(sin(vec2(3.,7.)*(i0+1.))*43.);vec4 a1=textureGrad(texA,vec3(tuv+oa,L),gx,gy),a2=textureGrad(texA,vec3(tuv+ob,L),gx,gy);float w=smoothstep(.25,.75,f-.25*(a1.a-a2.a));a=mix(a1,a2,w);b=mix(textureGrad(texN,vec3(tuv+oa,L),gx,gy),textureGrad(texN,vec3(tuv+ob,L),gx,gy),w);}else
#endif
 {a=textureGrad(texA,vec3(tuv,L),gx,gy);b=textureGrad(texN,vec3(tuv,L),gx,gy);}
 if(wat){vec4 b2=texture(texN,vec3(uv*1.7-vec2(now*.013,-now*.009),L));b.xy=(b.xy+b2.xy)*.5;}
 vec2 nn=b.xy*2.-1.;float rough=b.z,ao=b.w,metal=is(6.)?.30:is(27.)?.85:0.,far=smoothstep(60.,15.,dist);
#if FX>0
 if(dist<7.&&!wat&&!is(13.)){float k=1.-smoothstep(3.,7.,dist);vec2 fu=uv*sc[li]*2.7;float n0=texture(noiseT,fu).g,n1=texture(noiseT,fu+vec2(.006,0.)).g,n2=texture(noiseT,fu+vec2(0.,.006)).g;nn+=vec2(n0-n1,n0-n2)*.85*k*rough;a.rgb*=1.+(n0-.5)*.16*k;}
#endif
 vec3 N=normalize(gn+(T*nn.x+B*nn.y)*(.35+.65*far));
 vec3 alb=a.rgb*a.rgb*vc;float mac=texture(noiseT,wp.xz*.021+wp.y*.013).r,mic=texture(noiseT,vec2(wp.x+wp.z,wp.y)*.083).g,mid=texture(noiseT,vec2(wp.x-wp.z,wp.y*.9)*.19+wp.x*.05).r;alb*=.80+.40*mac;float wall=1.-abs(gn.y);
 if(!leaf&&!wat){// dirt near the ground, rain streaks below ledges, dust in the corners
  float hy=wp.y+mic*.8-.3;alb*=mix(vec3(1.),mix(vec3(.62,.58,.53),vec3(1.),smoothstep(0.,1.2,hy)),wall*step(wp.y,3.));float st=texture(noiseT,vec2((wp.x+wp.z)*.62,wp.y*.022)).r*texture(noiseT,vec2((wp.x+wp.z)*2.1,wp.y*.05)).r;alb*=1.-wall*smoothstep(.27,.46,st)*.22*smoothstep(.40,.62,mac+.15*mid);alb*=mix(.86,1.,ao);rough=mix(rough,min(1.,rough+.15),smoothstep(.45,.7,mid)*.5);}
 // rust grows over bare and painted metal without ever repeating
 if(rust>0.&&(is(6.)||is(12.)||is(27.))){float q=texture(noiseT,uv*sc[li]*.19+.31).r*.52+texture(noiseT,uv*sc[li]*.83+.7).g*.30+texture(noiseT,uv*sc[li]*2.9+.2).g*.18+.10*(1.-ao)+.06*smoothstep(1.,0.,wp.y)-.05*wp.y*.08;float k=smoothstep(.715-.13*rust,.75-.13*rust,q),h=smoothstep(.62-.13*rust,.73-.13*rust,q);vec3 rc=mix(vec3(.050,.022,.012),vec3(.165,.062,.024),mic)*(.55+.8*mid);alb=mix(alb*mix(vec3(1.),vec3(.82,.66,.52),h*.7),rc,k);rough=mix(rough,.92,k);metal*=1.-k;}
 if(moss>0.&&!wat&&!leaf&&!is(18.)&&!is(13.)){float k=smoothstep(.25,.95,gn.y)*(is(19.)?.0:.72)+wall*smoothstep(1.3,0.,wp.y)*.55;float mn=texture(noiseT,wp.xz*.13+wp.y*.17).r,g=moss*k*smoothstep(.42,.60,mn+.14*(1.-a.a));alb=mix(alb,mix(vec3(.030,.048,.008),vec3(.095,.135,.026),mic)*(.7+.6*mid),g);rough=mix(rough,.96,g);}
 if(moss<0.&&is(20.))alb=vec3(dot(alb,vec3(.30,.59,.11)))*vec3(.94,.98,1.06);
 if(moss<0.&&!wat&&!is(9.)&&!leaf&&!is(13.)){float mn=texture(noiseT,wp.xz*.09+wp.y*.13).r,k=smoothstep(.45,.9,gn.y)*smoothstep(.20,.40,mn+.12*mic+.10*(1.-a.a))+wall*smoothstep(.55,0.,wp.y+mn*.5-.25)*.8;k=clamp(k,0.,.97);float f1=texture(noiseT,wp.xz*.9).g,f2=texture(noiseT,wp.xz*.9+.004).g;alb=mix(alb,vec3(.70,.76,.84)*(.90+.14*mic),k);N=normalize(mix(N,gn+vec3(f1-f2,0.,f2-f1)*.9+vec3(mic-.5,0.,mid-.5)*.12,k*.85));rough=mix(rough,.62+.3*f1,k);metal*=1.-k;ao=mix(ao,1.,k);}
 float gloss=0.;
 // puddles and damp ground
 if(wet>0.&&gn.y>.8&&!wat&&!leaf){float pn=texture(noiseT,wp.xz*.043+.17).r*.72+texture(noiseT,wp.xz*.16+.4).r*.28-.10*(a.a-.5);float pd=smoothstep(.60-.14*wet,.655-.14*wet,pn),dm=smoothstep(.44-.12*wet,.66-.12*wet,pn);alb*=mix(1.,.50,dm*.55+.45*wet);rough=mix(rough,rough*.55,dm*.8);float rp=texture(noiseT,wp.xz*.55+now*.006).g-texture(noiseT,wp.xz*.55+vec2(.01,now*.006)).g;N=normalize(mix(N,gn+vec3(rp,0.,-rp)*.05,pd));rough=mix(rough,.05,pd);alb*=mix(1.,.62,pd);ao=mix(ao,1.,pd);selfSh=mix(selfSh,1.,pd);gloss=max(pd,dm*.6);}
 if(wat||is(13.)||is(9.))gloss=1.;if(is(27.)&&rough<.45)gloss=1.;
 vec3 c=lightUp(wp,N,gn,alb,rough,metal,ao,gloss);if(leaf){float bk=max(dot(-gn,sunD),0.)*.55+pow(max(dot(-toE/dist,sunD),0.),3.)*.35;if(bk>.01)c+=alb*vec3(1.1,1.25,.45)*sunC*bk*shadow(wp,-gn)*.8;}
 o=vec4(haze(c,wp),1.);}`;
// rivers, pools and waterfalls. Drawn after everything solid, so it can see what lies under it: the bed bends and darkens with depth, light dances on it, foam gathers at the banks
const WATERVS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;uniform mat4 vp;out vec3 wp;out vec3 fl;out vec3 vc;flat out float mk;void main(){wp=p;fl=n;vc=c;mk=m;gl_Position=vp*vec4(p,1.);}`;
const WATERFS = `in vec3 wp;in vec3 fl;in vec3 vc;flat in float mk;uniform sampler2D scT,scZ;uniform vec3 zp,wr,wu;uniform float ref;uniform vec4 RP[8];uniform vec4 FA,FB;out vec4 o;
#if FX<2
uniform samplerCube envT;
#endif
${LIGHT}
float lz(float d){return zp.x/(zp.y-d*zp.z);}
float ht(vec2 p,float t){return texture(noiseT,p*.085+vec2(t*.011,-t*.007)).r*1.5+texture(noiseT,p*.21-vec2(t*.013,t*.017)).r*.62+texture(noiseT,p*.53+vec2(-t*.031,t*.022)).r*.16;}
vec2 slope(vec2 p,float t){const float e=.045;float h=ht(p,t);return vec2(ht(p+vec2(e,0.),t)-h,ht(p+vec2(0.,e),t)-h)/e;}
void main(){vec3 V=eye-wp;float L=length(V);V/=L;vec3 tint=pow(vc,vec3(.4545));
 if(mk>.5){// falling water: sheets and threads that stretch as they drop
  float u=abs(fl.x)>abs(fl.z)?wp.z:wp.x,k=(FB.x-wp.y)/FB.x,v=pow(max(k,0.),.62)*2.1;vec2 q=vec2(u,v);
  float a=texture(noiseT,vec2(q.x*.42,q.y*.16-now*.34)).r,b=texture(noiseT,vec2(q.x*1.15+.3,q.y*.21-now*.52)).r,c=texture(noiseT,vec2(q.x*3.1+.7,q.y*.17-now*.61)).g,w=texture(noiseT,vec2(q.x*.23+now*.01,.4)).r;
  float s=a*.42+b*.38+c*.30+(w-.5)*.55,wh=smoothstep(.50,.74,s),bot=smoothstep(.72,1.,k+.10*b),top=smoothstep(.10,.0,k);vec3 N=normalize(vec3(fl.x,0.,fl.z)*(dot(fl,V)<0.?-1.:1.)+vec3(b-.5,.2+a-.5,c-.5)*1.1);
  float sh=shadow(wp,vec3(0.,1.,0.));vec3 am=ambient(wp,N,N),lg=am*1.25+sunC*sh*(.30+.45*max(dot(N,sunD),0.));vec3 R=reflect(-V,N),e=textureLod(envT,R,2.).rgb;
  vec3 deep=vec3(.045,.095,.100)*tint*(am*1.9+sunC*sh*.26)+e*.16,cl=mix(deep,vec3(.78,.88,.90)*lg,clamp(wh*.72+.10*c+bot*(.45+.6*c)+top*.35,0.,1.));cl+=sunC*sh*pow(max(dot(N,normalize(V+sunD)),0.),60.)*1.2;o=vec4(haze(cl,wp),1.);return;}
 vec2 f=fl.xz*2.6,p=wp.xz;float t0=fract(now*.21),t1=fract(now*.21+.5),bl=abs(t0*2.-1.),far=1.-smoothstep(9.,55.,L);vec2 g;
 g=dot(f,f)>.01?mix(slope(p-f*t0,now),slope(p-f*t1+.37,now),bl):slope(p,now*1.6);float df=1e3;if(FB.x>0.){vec2 a=FA.zw-FA.xy;df=length(p-FA.xy-a*clamp(dot(p-FA.xy,a)/dot(a,a),0.,1.));}
 float boil=exp(-df*.55);g*=(.13+.20*min(length(f)*.35,.6)+.95*boil)*(.30+.70*far);float ring=0.;
 for(int i=0;i<8;i++){if(RP[i].w<=0.)continue;vec2 d=p-RP[i].xy;float l=length(d)+1e-4,ag=RP[i].z,q=l-ag*1.25,k=RP[i].w*exp(-ag*1.7)*exp(-q*q*9.)*smoothstep(.0,.12,l);ring+=k;g+=d/l*cos(q*17.)*k*.85;}
 vec2 gx=dFdx(g),gy=dFdy(g);float va=min(dot(gx,gx)+dot(gy,gy),4.);g/=1.+va*2.2;float rg=min(va*.5,.10);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));float nv=clamp(dot(N,V),.02,1.),sh=shadow(wp,vec3(0.,1.,0.));vec3 am=ambient(wp,vec3(0.,1.,0.),vec3(0.,1.,0.));
 vec3 scat=vec3(.022,.080,.074)*tint*(am*1.15+sunC*sh*.26);float th=1.2,dv=.3,al=1.;vec3 bed=vec3(0.);
 if(ref>.5){vec2 uv=gl_FragCoord.xy/vec2(textureSize(scZ,0));float z=lz(gl_FragCoord.z),zb=lz(textureLod(scZ,uv,0.).r);th=max(0.,(zb-z)*L/z);dv=th*V.y;vec2 of=vec2(dot(vec3(N.x,0.,N.z),wr),dot(vec3(N.x,0.,N.z),wu))*min(th,1.3)*.42/max(L,.8);vec2 u2=clamp(uv+of,vec2(.002),vec2(.998));float z2=lz(textureLod(scZ,u2,0.).r);if(z2<z){u2=uv;z2=zb;}
  float t2=max(0.,(z2-z)*L/z);vec3 bp=eye-V*(z2*L/z);bed=min(textureLod(scT,u2,0.).rgb,vec3(6.));float c1=texture(noiseT,bp.xz*.21+now*.012).r,c2=texture(noiseT,bp.xz*.18-now*.011+.4).r,ca=pow(clamp(1.-abs(c1-c2)*9.,0.,1.),3.);bed*=.80+ca*(.35+1.9*sh)*exp(-t2*.55);vec3 ab=exp(-t2*vec3(2.1,.95,1.0)/max(tint,vec3(.5)));bed=bed*ab+scat*(1.-ab);}
 else{al=clamp(.62+.38*pow(1.-nv,3.),0.,1.);bed=scat*1.5;}
 vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 e=textureLod(envT,R,mix(2.4,.9,far)+rg*18.).rgb;
#if FX>1
 vec4 s=trace(wp+vec3(0.,.02,0.),R);e=mix(e,min(s.rgb,vec3(3.)),s.a*.85*(1.-rg*5.));
#endif
 // the waterfall hides what is behind it from the pool as well, and the pool shows it
 if(FB.x>0.){vec2 a=FA.xy-p,d=FA.zw-FA.xy,q=vec2(-d.y,d.x);float dn=dot(R.xz,q),k=dot(a,q)/(abs(dn)<1e-4?1e-4:dn);if(k>0.){vec2 w=p+R.xz*k;float u=dot(w-FA.xy,d)/dot(d,d),y=wp.y+R.y*k,m=smoothstep(-.02,.02,u)*smoothstep(1.02,.98,u)*smoothstep(FB.x+.25,FB.x-.25,y);
#if FX>1
  if(trT<k-.35)m=0.;
#endif
  float l=length(d),s1=texture(noiseT,vec2(u*l*.42,.3-now*.05)).r*.6+texture(noiseT,vec2(u*l*1.15+.3,y*.05-now*.1)).r*.5;vec3 fc=mix(vec3(.07,.13,.14),vec3(.62,.72,.74),smoothstep(.42,.72,s1)*.75+.25*smoothstep(1.,0.,y))*(am*1.1+sunC*sh*.22);e=mix(e,fc,m);}}
 float F=.024+.976*pow(1.-nv,5.);vec3 c=mix(bed,e,clamp(F*1.12+.02,0.,1.));vec3 H=normalize(V+sunD);float nh=max(dot(N,H),0.),a2=mix(.0032,.0009,far)+rg,d=nh*nh*(a2-1.)+1.;c+=sunC*sh*min(a2/(d*d+1e-7)*.10,16.)*(F+.05)/(1.+rg*60.);
 // foam: a lace at the banks and round legs, and churned white under the fall
 vec2 fp=p-f*(t0<.5?t0:t1)*.0;float n1=mix(texture(noiseT,(p-f*t0)*.62).g,texture(noiseT,(p-f*t1)*.62+.37).g,bl),n2=texture(noiseT,p*1.9+now*.021).g,ed=ref>.5?smoothstep(.02+.17*n1,.0,dv):0.,wv=.5+.5*sin(dv*62.-now*2.1+n1*7.);
 float fo=smoothstep(.52,.80,n1*.62+n2*.42+ed*(.26+.20*wv)-.06)*step(.001,ed)+smoothstep(.62,.88,n1*.62+n2*.40+boil*.62-.10)*smoothstep(3.4,.6,df)+smoothstep(.25,.7,ring)*.22*n2;fo=clamp(fo,0.,.92);
 c=mix(c,vec3(.80,.88,.87)*(am*1.15+sunC*sh*.42),fo);al=max(al,fo);c=haze(c,wp);o=vec4(c*al,al);}`;
// materials for guns and people: 0 matte, 1 gun metal, 2 wood, 3 cloth, 4 camo, 5 skin, 6 lens, 7 glowing, 8 rubber, 9 bright metal, 10 leather
const MODELVS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;uniform mat4 vp,M;out vec3 wp;out vec3 vn;out vec3 vc;out vec3 op;out vec3 on;flat out float mt;
void main(){vec4 w=M*vec4(p,1.);wp=w.xyz;vn=mat3(M)*n;on=n;op=p;vc=c;mt=m;gl_Position=vp*w;}`;
// the same for people: every point follows one or two bones
const BODYVS = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;layout(location=4)in vec3 k;uniform mat4 vp;uniform mat4 bn[13];out vec3 wp;out vec3 vn;out vec3 vc;out vec3 op;out vec3 on;flat out float mt;
void main(){mat4 M=bn[int(k.x+.5)]*k.z+bn[int(k.y+.5)]*(1.-k.z);vec4 w=M*vec4(p,1.);wp=w.xyz;vn=mat3(M)*n;on=n;op=p;vc=c;mt=m;gl_Position=vp*w;}`;
const BODYDS = `layout(location=0)in vec3 p;layout(location=4)in vec3 k;uniform mat4 vp;uniform mat4 bn[13];void main(){gl_Position=vp*((bn[int(k.x+.5)]*k.z+bn[int(k.y+.5)]*(1.-k.z))*vec4(p,1.));}`;
const MODELFS = `in vec3 wp;in vec3 vn;in vec3 vc;in vec3 op;in vec3 on;flat in float mt;uniform vec4 tint,seen;uniform float studio;uniform sampler2D skinT;uniform vec4 skB,skP,skA;uniform float skF,coat;out vec4 o;${LIGHT}
float tn(vec3 p,float s){vec3 a=abs(on);a/=a.x+a.y+a.z;return texture(noiseT,p.zy*s).r*a.x+texture(noiseT,p.xz*s).r*a.y+texture(noiseT,p.xy*s).r*a.z;}
float tg(vec3 p,float s){vec3 a=abs(on);a/=a.x+a.y+a.z;return texture(noiseT,p.zy*s).g*a.x+texture(noiseT,p.xz*s).g*a.y+texture(noiseT,p.xy*s).g*a.z;}
vec3 bump(vec3 n,float h,float k){vec3 dx=dFdx(wp),dy=dFdy(wp);vec3 r1=cross(dy,n),r2=cross(n,dx);float d=dot(dx,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g*k+1e-9*n);}
// tiny flakes in the lacquer: each one flashes when the light meets it at its own angle
float glint(vec3 R){vec3 q=op*vec3(900.,900.,620.),i=floor(q);float h=fract(sin(dot(i,vec3(12.99,78.23,37.72)))*43758.55),h2=fract(h*57.31);vec3 f=fract(q)-.5;return step(.93,h2)*pow(max(0.,cos((dot(R,vec3(2.1,3.3,1.7))+h)*6.2832*1.5)),40.)*smoothstep(.5,.1,length(f))*clamp(1.4-length(eye-wp)*1.1,0.,1.);}
// woven threads, seen only from close by
float weave(vec3 p,float f){vec3 a=abs(on);vec2 q=a.x>a.y&&a.x>a.z?p.zy:a.y>a.z?p.xz:p.xy;q*=f;return sin(q.x*6.2832)*sin(q.y*6.2832);}
void main(){vec3 n=normalize(vn),alb=vc;float r=.6,me=0.,ao=1.,sheen=0.,gl=1.;if(mt>6.5&&mt<7.5){o=vec4(vc*5.,1.);return;}
 float dist=length(eye-wp),near=1.-smoothstep(1.2,5.,dist),a=tn(op,1.7),b=tn(op,7.);if(mt<.5){r=.50+.22*b;alb*=.88+.24*a;n=bump(n,tg(op,24.)*.0006,near);}
 else if(mt<1.5){float w=tg(op,61.),w2=tn(op*vec3(1.,1.,.22),90.);me=.78;r=.33+.12*b+.05*w;alb*=.92+.10*a+.05*w;alb+=.035*smoothstep(.70,.86,w2)*near;n=bump(n,w*.00009,near);}
 else if(mt<2.5){float g=texture(noiseT,vec2(op.y*5.+op.x*3.,op.z*.45)).r,g2=texture(noiseT,vec2(op.y*16.,op.z*1.3)).g;alb*=.52+.62*g+.40*g2;r=.24+.22*g;n=bump(n,g2*.0006,near);}
 else if(mt<4.5){float w=weave(op,190.),fo=tn(op*vec3(1.,.55,1.),2.3),f2=tn(op*vec3(1.,.7,1.)+.4,5.1);if(mt<3.5)alb*=.80+.26*a+.10*fo;else{float q=tn(op+.31,1.1),q2=tn(op*1.3+.7,1.9);alb*=q>.56?.52:q2>.54?1.35:.92;alb*=.88+.24*b;}alb*=1.+.045*w*near;alb*=mix(.80,1.,smoothstep(.36,.52,fo));r=.92;sheen=.35;n=bump(n,fo*.020+f2*.0065+w*.00025*near,.85);}
 else if(mt<5.5){float po=tg(op,34.);alb*=.90+.18*a;alb=mix(alb,alb*vec3(1.12,.80,.74),smoothstep(.50,.72,b)*.35);r=.46+.14*po;n=bump(n,po*.0006,near);sheen=.12;}
 else if(mt<6.5){r=.05;me=.35;}else if(mt<8.5){float g=tg(op,96.);r=.58+.14*b;alb*=.90+.18*b;n=bump(n,g*.00010,near);}else if(mt<9.5){float br_=tn(op*vec3(6.,6.,.5),40.);me=.97;r=.13+.10*a+.10*br_;alb*=.90+.10*b+.10*br_;}else if(mt>10.5){vec3 q3=op*470.;vec3 an3=abs(on);vec2 q=an3.x>an3.y&&an3.x>an3.z?q3.zy:an3.y>an3.z?q3.xz:q3.xy;q=mat2(.707,-.707,.707,.707)*q;vec2 f=fract(q)-.5;vec2 fw=fwidth(q);float dt=smoothstep(.46,.18,length(f))*near*(1.-smoothstep(.16,.42,max(fw.x,fw.y)));gl=.6;r=.66+.12*b;alb*=.92+.12*b+.08*dt;n=bump(n,dt*.00012,1.);}else{float w=tg(op,13.),cr=tn(op,11.);alb*=.74+.34*a+.18*cr;r=.86+.10*w;gl=.30;sheen=.10;n=bump(n,cr*.0007+w*.0002,near*.7);}
 vec3 em=vec3(0.);float ct=0.;if(skP.x>.5&&(mt<2.5||mt>7.5)){float lum=max(vc.r,max(vc.g,vc.b));if(lum>.0035||mt>.5){vec2 q=vec2((op.z-skB.x)*skB.z,(op.y-skB.y+abs(op.x)*sign(on.y)*smoothstep(.5,.8,abs(on.y))*.8)*skB.w);if(skF>.5&&skF<1.5&&op.x>0.)q.x=1.-q.x;if(skF>1.5)q=skF>2.5?vec2((skB.x-op.y)*skB.z,(skB.y+(skF>3.5?op.x:-op.x))*skB.w):vec2((op.z-skB.x)*skB.z,(op.y-skB.y)*skB.w);vec4 t=texture(skinT,q);bool dk=lum<.0108;vec3 pc=dk?skA.rgb:t.rgb*t.rgb;float gz=clamp(dot(normalize(eye-wp),n),0.,1.);pc=mix(pc,pc.gbr*1.15,skA.a*pow(1.-gz,1.4));float W=skP.y;vec3 po=op+W*vec3(3.1,1.7,2.3);
  // how much paint is gone follows the wear number: nothing on a new gun, thin lines and edges first, bare patches only on the really worn ones
  float cv=clamp(length(fwidth(normalize(vn)))/(length(fwidth(wp))+1e-6)*.0035,0.,1.),w=tn(po,6.)*.6+tn(po,27.)*.4+.05*tn(po,7.)+cv*.20*smoothstep(.06,.40,W);float lim=W<.07?mix(1.05,.86,W/.07):W<.15?mix(.86,.79,(W-.07)/.08):W<.38?mix(.79,.65,(W-.15)/.23):W<.45?mix(.65,.595,(W-.38)/.07):mix(.595,.455,(W-.45)/.55);
  float ln=tn(po*vec3(1.,1.3,.16)+.21,38.),wn=max(smoothstep(0.,.030,w-lim),smoothstep(0.,.03,ln-mix(.90,.70,smoothstep(.05,.7,W)))*.75*smoothstep(.10,.30,W)*near);pc*=1.-.30*smoothstep(.07,1.,W);bool gv=skF>1.5;float pr=skP.w+.10*b,pm=skP.z;if(gv&&mt>9.5&&mt<10.5){pc*=.86+.28*tn(op,13.);pm*=.35;pr=max(pr,.42);gl=.7;}
  // a painted blade is lacquer over polished steel: the colour itself mirrors, and there is a clear coat on top
  if(coat>.5&&mt>8.5&&mt<9.5&&!dk){float st=tn(op*vec3(6.,6.,.5),40.);pc=pc*(1.08+.16*st)+.018;pm=max(pm,.90);pr=min(skP.w,.15)*.7+.05+.07*st;ct=1.-wn;}
  alb=mix(pc,gv?pc*.35+vec3(.02):vec3(.11,.105,.10)*(.7+.6*b),wn);me=mix(pm,gv?0.:.75,wn);r=mix(pr,gv?.9:.5,wn);if(!dk)em=t.rgb*t.rgb*max(0.,.97-t.a)*2.6*(1.-wn);}}
 alb*=tint.rgb;if(studio>.5){vec3 V=normalize(eye-wp),k=normalize(vec3(.5,.8,.55)),k2=normalize(vec3(-.8,.25,.2)),k3=normalize(vec3(.1,-.6,-.8));vec3 f0=mix(vec3(.04),alb,me),dif=alb*(1.-me);vec3 c=dif*(vec3(1.75,1.62,1.45)*max(dot(n,k),0.)+vec3(.5,.7,1.)*max(dot(n,k2),0.)+vec3(.30,.32,.36)*(.75+.25*n.y));for(int i=0;i<3;i++){vec3 H=normalize(V+(i==0?k:i==1?k2:k3));float a2=r*r;a2*=a2;float nh=max(dot(n,H),0.),d=nh*nh*(a2-1.)+1.;c+=f0*(i==0?3.:i==1?1.6:.8)*min(a2/(3.14*d*d)*.6,5.);}vec3 R=reflect(-V,n);float soft=smoothstep(.55-.4*r,.75+.4*r,R.y)*1.35+smoothstep(.10,.0,abs(R.y-.12)-.05*(1.+r))*.45*smoothstep(-.2,.5,R.x)+smoothstep(.12,.0,abs(R.x+.75)-.05)*.35;float fr=pow(1.-max(dot(n,V),0.),5.);c+=(f0+(1.-f0)*fr*(1.-r)*.6)*(vec3(.09,.095,.11)+vec3(1.02,1.0,.98)*soft)*(1.-r*.65);c+=alb*sheen*pow(1.-max(dot(n,V),0.),3.);
  if(ct>0.){float nv=max(dot(n,V),0.),fc=.055+.945*pow(1.-nv,5.),s2=smoothstep(.50,.60,R.y)*1.5+smoothstep(.07,.0,abs(R.y-.16))*1.1+smoothstep(.06,.0,abs(R.x+.72))*.9+smoothstep(.05,.0,abs(R.x-.55))*.5;vec3 fm=.6+.4*cos(6.2832*(nv*1.2+vec3(0.,.33,.67)));c+=ct*(.10+fc)*s2*mix(vec3(1.),fm,.45);c+=ct*glint(R)*(1.2+2.*s2);}o=vec4(c+em,1.);return;}
 shineK=gl;vec3 c=lightUp(wp,n,normalize(vn),alb,r,me,ao,0.)+em;
 if(ct>0.){vec3 V=normalize(eye-wp),R=reflect(-V,n),H=normalize(V+sunD);float nv=max(dot(n,V),0.),fc=.055+.945*pow(1.-nv,5.),sh=shadow(wp,normalize(vn)),nh=max(dot(n,H),0.);
#if FX>1
  vec3 e=textureLod(envT,R,.5).rgb;
#else
  vec3 e=mirror(wp,R,.05,0.)*(.35+.65*sh);
#endif
  vec3 fm=.6+.4*cos(6.2832*(nv*1.2+vec3(0.,.33,.67)));c+=ct*((.075+fc)*e*mix(vec3(1.),fm,.45)+sunC*sh*(pow(nh,700.)*5.+pow(nh,60.)*.10)+glint(R)*(sunC*sh*.9+e*1.3));}if(sheen>0.){float rim=pow(1.-clamp(dot(normalize(eye-wp),n),0.,1.),3.);c+=alb*sheen*rim*ambient(wp,n,n)*1.6;}if(seen.w>0.){float al=dot(alb,vec3(.3,.5,.2))+.02,got=dot(c,vec3(.3,.5,.2))/al;c+=alb*max(0.,seen.w*(.72+.28*n.y)-got);} // nobody goes completely black in a dark corner; in normal light this does nothing
 c=mix(c,vec3(1.6,.35,.25),tint.a);o=vec4(haze(c,wp),1.);}`;
const SKYFS = `in vec2 uv;uniform vec3 cr,cu,cf;uniform float night,cloud;out vec4 o;${LIGHT}
float cl(vec2 s){float n=texture(noiseT,s*.040).r*.50+texture(noiseT,s*.097+.3).r*.27+texture(noiseT,s*.23+.6).r*.15+texture(noiseT,s*.61+.1).g*.08;return smoothstep(.62-cloud*.16,.80-cloud*.10,n);}
void main(){vec2 q=uv*2.-1.;vec3 d=normalize(cf+cr*q.x+cu*q.y);vec3 c=skyCol(d);float s=dot(d,sunD);
 if(night>.5&&d.y>.0){vec3 g=floor(d*170.);float h=fract(sin(dot(g,vec3(12.99,78.23,37.7)))*43758.5);vec3 f=fract(d*170.)-.5;c+=vec3(.8,.9,1.)*step(.9965,h)*smoothstep(.40,.05,length(f))*(.5+.5*sin(now*2.+h*90.))*smoothstep(.02,.25,d.y)*.9;}
 float disk=night>.5?smoothstep(.99925,.99945,s):smoothstep(.9994,.9998,s);c+=night>.5?vec3(1.5,1.6,1.75)*disk*(.75+.5*texture(noiseT,d.xy*9.).r):vec3(18.,14.,9.)*disk;c+=(night>.5?vec3(.10,.12,.17):vec3(.9,.62,.34)*.35)*pow(max(s,0.),night>.5?90.:220.);
 if(d.y>.008){vec2 p=d.xz/(d.y+.11)+now*.004;float k=cl(p);if(k>.004){float lit=clamp(1.15-cl(p+sunD.xz*.55/(sunD.y+.3))*.95,0.,1.);vec3 base=mix(skyLo*.62+skyHi*.10,skyLo*.55+sunC*.30,lit);base+=sunC*pow(max(s,0.),12.)*.45*(1.-k);c=mix(c,base,k*.88*smoothstep(.01,.20,d.y));}
  vec2 p2=d.xz/(d.y+.22);float ci=texture(noiseT,p2*vec2(.05,.19)+.2).r*texture(noiseT,p2*vec2(.13,.4)).r;c=mix(c,skyLo*.8+sunC*.16,smoothstep(.26,.52,ci)*.30*smoothstep(.05,.3,d.y)*(1.-night*.7));}
 c=mix(c,mix(hazeC,hazeS,pow(max(s,0.),4.)*.6),smoothstep(.16,-.01,d.y)*.72);if(d.y<0.)c=mix(c,groundC*.8,smoothstep(0.,-.05,d.y));o=vec4(c,1.);}`;
const DECALVS = `layout(location=0)in vec3 p;layout(location=1)in vec3 r;layout(location=2)in vec3 u;layout(location=3)in vec4 q;uniform mat4 vp;out vec2 uv;out vec3 wp;out vec3 vn;out float al;void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);vec3 w=p+r*(k.x-.5)+u*(k.y-.5);vn=normalize(cross(r,u));if(q.w<0.)vn=-vn;w+=vn*.012;wp=w;uv=q.xy+vec2(k.x,1.-k.y)*q.z;al=abs(q.w);gl_Position=vp*vec4(w,1.);}`;
const DECALFS = `in vec2 uv;in vec3 wp;in vec3 vn;in float al;uniform sampler2D atlas;out vec4 o;${LIGHT}void main(){vec4 t=texture(atlas,uv);float a=t.a*al;if(a<.02)discard;a*=.72+.28*texture(noiseT,wp.xy*.31+wp.z*.27).g*1.6;a*=smoothstep(.12,.42,texture(noiseT,(wp.xy+wp.zz)*.9).g+.35*al);vec3 c=lightUp(wp,vn,vn,t.rgb*t.rgb/max(t.a*t.a,.01),.9,0.,1.,0.);o=vec4(haze(c,wp),min(a,1.));}`;
// blades of grass and small weeds: thousands of copies of one blade
const GRASSVS = `layout(location=0)in vec3 p;layout(location=1)in vec4 q;layout(location=2)in vec3 c;uniform mat4 vp;uniform vec3 eye;uniform float now;out vec3 wp;out vec3 vn;out vec3 vc;out float hh;void main(){int i=gl_VertexID;float t=float(i>>1)/3.;float s=float(i&1)*2.-1.;float an=q.x,h=q.y,w=q.z,bd=q.w;float d=length(p-eye);w*=1.+d*.045;vec3 side=vec3(cos(an),0.,sin(an)),f=vec3(-side.z,0.,side.x);float g=now*1.7+p.x*.35+p.z*.28;float wi=(sin(g)+.5*sin(g*2.7+an*3.))*.10+.05;float k=t*t;vec3 o=p+side*s*w*(1.-t*.92)+vec3(0.,h*t,0.)+f*(bd*k*h)+vec3(wi*k*h,0.,wi*.6*k*h);wp=o;hh=t;vn=normalize(vec3(0.,1.,0.)+f*.45+side*s*.35);vc=c;gl_Position=vp*vec4(o,1.);}`;
const GRASSFS = `in vec3 wp;in vec3 vn;in vec3 vc;in float hh;out vec4 o;${LIGHT}void main(){vec3 n=normalize(vn);vec3 alb=vc*(.38+.80*hh);vec3 V=normalize(eye-wp);float sh=shadow(wp,vec3(0.,1.,0.));vec3 c=alb*(sunC*sh*(.55*max(dot(n,sunD),0.)+.22)+ambient(wp,vec3(0.,1.,0.),n)*(.45+.55*hh));c+=alb*vec3(1.1,1.2,.5)*sunC*sh*pow(max(dot(-V,sunD),0.),3.)*.6*hh;o=vec4(haze(c,wp),1.);}`;
// fire, dust, sparks, blood, tracers. type: 0 soft puff, 1 fire, 2 spark/glow, 3 streak
const PARTVS = `layout(location=0)in vec4 a;layout(location=1)in vec4 c;layout(location=2)in vec4 b;uniform mat4 vp;uniform vec3 cr,cu;uniform vec3 eye;out vec2 q;out vec4 col;out vec3 wp;flat out float ty;out float sd;void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=k;col=c;ty=floor(b.w);sd=fract(b.w);vec3 w;if(ty>2.5){vec3 d=b.xyz;vec3 m=a.xyz+d*(k.y*.5+.5);vec3 s=normalize(cross(d,eye-m));w=m+s*k.x*a.w;}else{float an=b.x;vec2 z=vec2(k.x*cos(an)-k.y*sin(an),k.x*sin(an)+k.y*cos(an));w=a.xyz+(cr*z.x+cu*z.y)*a.w;}wp=w;gl_Position=vp*vec4(w,1.);}`;
const PARTFS = `in vec2 q;in vec4 col;in vec3 wp;flat in float ty;in float sd;uniform sampler2D depthT,noiseT;uniform vec3 zp;uniform float now;out vec4 o;float lz(float d){return zp.x/(zp.y-d*zp.z);}void main(){float r=length(q),a;vec3 c=col.rgb;if(ty<.5){float n=texture(noiseT,q*.21+sd*7.3).r;a=smoothstep(1.,.15,r+(n-.5)*.9);c*=.75+.5*n;}else if(ty<1.5){float n=texture(noiseT,vec2(q.x*.30+sd*5.,q.y*.22+sd*3.-now*.55)).r;float s=smoothstep(1.,.1,length(q*vec2(1.25,1.))+(n-.42)*1.7);a=s;c*=mix(vec3(1.,.28,.06),vec3(1.4,1.05,.5),s*s);}else if(ty<2.5)a=pow(max(0.,1.-r),2.);else a=1.-abs(q.x);float sz=lz(texelFetch(depthT,ivec2(gl_FragCoord.xy),0).r),fz=lz(gl_FragCoord.z);a*=clamp((sz-fz)*(ty>1.5?20.:2.5),0.,1.);a*=clamp((fz-.15)*3.,0.,1.);a*=abs(col.a);if(a<.003)discard;o=vec4(c*a,col.a<0.?0.:a);}`;
// smoke grenades: a real volume you can stand in, thinned by an HE blast
const SMOKEFS = `in vec2 uv;uniform vec3 cr,cu,cf,eye,sunD,cLo,cHi;uniform sampler2D depthT;uniform sampler3D noise3,smokeT;uniform vec3 zp;uniform vec4 SP[8];uniform float now;out vec4 o;
const vec3 GS=vec3(${(26 * .4).toFixed(2)},${(12 * .4).toFixed(2)},${(26 * .4).toFixed(2)});
// how much smoke there is at a point, before the billows are cut in. All clouds share one texture, one above the other
float cloud(vec3 p){float d=0.;for(int i=0;i<8;i++){float a=SP[i].w;if(a<=0.)continue;vec3 q=(p-SP[i].xyz)/GS;if(q.x<=0.||q.y<=0.||q.z<=0.||q.x>=1.||q.y>=1.||q.z>=1.)continue;d=max(d,textureLod(smokeT,vec3(q.x,max(q.y,.06),(clamp(q.z,.02,.98)+float(i))/8.),0.).r*a);}return d;}
float puff(vec3 p,vec3 dr){return textureLod(noise3,p*.13+dr,0.).r*.50+textureLod(noise3,p*.34+dr*1.7,0.).r*.32+textureLod(noise3,p*.85+dr*2.6,0.).r*.18;}
void main(){vec2 q=uv*2.-1.;vec3 d=cf+cr*q.x+cu*q.y;float dl=length(d);float z=zp.x/(zp.y-texelFetch(depthT,ivec2(gl_FragCoord.xy),0).r*zp.z);float mx=z*dl;d/=dl;float T=1.;vec3 C=vec3(0.);float jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5);
 vec3 iv=1./(abs(d)+1e-6)*(step(0.,d)*2.-1.);float t0=1e9,t1=0.;for(int i=0;i<8;i++){if(SP[i].w<=0.)continue;vec3 a=(SP[i].xyz-eye)*iv,b=(SP[i].xyz+GS-eye)*iv,lo=min(a,b),hi=max(a,b);float n=max(max(lo.x,lo.y),max(lo.z,0.)),f=min(hi.x,min(hi.y,hi.z));if(f<=n)continue;t0=min(t0,n);t1=max(t1,f);}t1=min(t1,mx);if(t1<=t0)discard;
#if FX>0
 const int N=44;float st=max(.13,(t1-t0)/42.);
#else
 const int N=26;float st=max(.20,(t1-t0)/25.);
#endif
 float t=t0+st*jit;for(int k=0;k<N;k++){if(t>t1||T<.015)break;vec3 p=eye+d*t;float b=cloud(p);if(b>.02){vec3 dr=vec3(now*.010,-now*.022,now*.012);float n=puff(p,dr),den=smoothstep(.34,.66,b*1.12+(n-.5)*1.5*(1.-b*.62));
  if(den>.004){vec3 l=p+sunD*.42;float a=1.-exp(-den*4.6*st),n2=puff(l,dr),up=cloud(l),li=clamp(.40+(b-up)*.75+(n-n2)*2.6+(.5-n)*.35,0.,1.);li=mix(li,1.,.22*clamp(p.y/4.,0.,1.));C+=T*a*mix(cLo,cHi,li);T*=1.-a;}}t+=st;}
 o=vec4(C,1.-T);}`;
// contact shadows: how much of the space around a point is blocked, worked out from the depth picture at half size
const AOFS = `in vec2 uv;uniform sampler2D depthT;uniform vec3 zp;uniform vec2 tn;out vec4 o;float lz(vec2 u){return zp.x/(zp.y-textureLod(depthT,u,0.).r*zp.z);}vec3 P(vec2 u){float z=lz(u);return vec3((u*2.-1.)*tn*z,z);}
void main(){vec3 p=P(uv);if(p.z>90.){o=vec4(1.,p.z,0.,1.);return;}vec2 px=1./vec2(textureSize(depthT,0));vec3 r=P(uv+vec2(px.x*2.,0.))-p,l=p-P(uv-vec2(px.x*2.,0.)),u=P(uv+vec2(0.,px.y*2.))-p,d=p-P(uv-vec2(0.,px.y*2.));vec3 n=normalize(cross(abs(u.z)<abs(d.z)?u:d,abs(r.z)<abs(l.z)?r:l));if(dot(n,p)>0.)n=-n;
 float R=.70,a=0.,ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,rs=min(.22,R/(p.z*tn.y*2.));const int N=FX>1?14:8;for(int i=0;i<N;i++){float k=(float(i)+.5)/float(N),h=ph+float(i)*2.39996;vec2 q=uv+vec2(cos(h)*tn.y/tn.x,sin(h))*k*rs;vec3 v=P(q)-p;float vv=dot(v,v),vn=dot(v,n);float f=max(0.,R*R-vv);a+=f*f*f*max(0.,(vn-.012*p.z*.12-.012)/(vv+.004));}
 a=max(0.,1.-a*5./(R*R*R*R*R*R*float(N))*.36);o=vec4(mix(a,1.,smoothstep(55.,90.,p.z)),p.z,0.,1.);}`;
// sunbeams and glowing air: walks along the view ray and asks at every step whether the sun reaches it
const VOLFS = `in vec2 uv;uniform sampler2D depthT;uniform sampler2DShadow shS;uniform sampler3D lampT,noise3;uniform mat4 mS;uniform vec3 zp,cr,cu,cf,eye,sunD,sunC;uniform float now,dens;out vec4 o;const vec3 WS=vec3(${WORLD.x}.,${WORLD.y}.,${WORLD.z}.);
void main(){vec2 q=uv*2.-1.;vec3 d=cf+cr*q.x+cu*q.y;float dl=length(d),z=zp.x/(zp.y-textureLod(depthT,uv,0.).r*zp.z),L=min(z*dl,FX>2?70.:52.);d/=dl;const int N=FX>2?30:16;float st=L/float(N),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;vec3 lm=vec3(0.);
 for(int i=0;i<N;i++){float t=(float(i)+j)*st;vec3 p=eye+d*t;float k=exp(-max(p.y,0.)*.16)*(.55+.9*texture(noise3,p*.045+vec3(now*.006,0.,now*.004)).r);vec3 m=(mS*vec4(p,1.)).xyz*.5+.5;float v=texture(shS,vec3(m.xy,m.z-.0006));if(m.x<0.||m.x>1.||m.y<0.||m.y>1.)v=1.;s+=v*k*st;vec4 l=texture(lampT,vec3((p.x+WS.x)/(2.*WS.x),p.y/WS.y,(p.z+WS.z)/(2.*WS.z)));lm+=l.rgb*l.rgb*k*st;}
 float c=dot(d,sunD),g=.62,ph=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.16+.10;o=vec4(sunC*s*ph*dens+lm*dens*.75,z);}`;
// smooths the two pictures above without smearing over edges
const BLUR2FS = `in vec2 uv;uniform sampler2D srcT;uniform vec4 b;out vec4 o;void main(){vec4 c=texture(srcT,uv);float z=b.z>.5?c.a:c.g,w=1.;vec4 s=c;for(int i=-3;i<=3;i++){if(i==0)continue;vec4 t=textureLod(srcT,uv+b.xy*float(i),0.);float k=exp(-float(i*i)*.10)*max(0.,1.-abs((b.z>.5?t.a:t.g)-z)/(.06*z+.05));s+=t*k;w+=k;}o=s/w;if(b.z>.5)o.a=z;else o.g=z;}`;
const COMPFS = `in vec2 uv;uniform sampler2D aoT,volT,srcT;uniform vec2 k;out vec4 o;void main(){float a=1.;if(k.x>0.){a=texture(aoT,uv).r;float l=dot(textureLod(srcT,uv,0.).rgb,vec3(.3,.6,.1));a=mix(1.,a,k.x*mix(1.,.45,smoothstep(.6,2.4,l)));}vec3 v=k.y>0.?texture(volT,uv).rgb:vec3(0.);o=vec4(v,a);}`;
// glow in five sizes
const DOWNFS = `in vec2 uv;uniform sampler2D srcT;uniform vec4 b;out vec4 o;vec3 S(float x,float y){vec3 c=min(textureLod(srcT,uv+vec2(x,y)*b.xy,0.).rgb,vec3(40.));return b.z>.5?c/(1.+max(c.r,max(c.g,c.b))*.25):c;}void main(){vec3 c=S(0.,0.)*.125+(S(-2.,2.)+S(2.,2.)+S(-2.,-2.)+S(2.,-2.))*.03125+(S(0.,2.)+S(-2.,0.)+S(2.,0.)+S(0.,-2.))*.0625+(S(-1.,1.)+S(1.,1.)+S(-1.,-1.)+S(1.,-1.))*.125;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);o=vec4(c,1.);}`;
const UPFS = `in vec2 uv;uniform sampler2D srcT;uniform vec4 b;out vec4 o;vec3 S(float x,float y){return textureLod(srcT,uv+vec2(x,y)*b.xy,0.).rgb;}void main(){o=vec4((S(0.,0.)*4.+(S(-1.,0.)+S(1.,0.)+S(0.,-1.)+S(0.,1.))*2.+S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))/16.*b.z,1.);}`;
// the eye gets used to dark tunnels and bright streets
const EXPFS = `in vec2 uv;uniform sampler2D srcT;uniform vec2 k;out vec4 o;void main(){float s=0.,w=0.;for(int y=0;y<7;y++)for(int x=0;x<9;x++){vec2 u=(vec2(x,y)+.5)/vec2(9.,7.);float q=1.4-length(u-.5);s+=log(max(.015,dot(textureLod(srcT,u,0.).rgb,vec3(.3,.6,.1))))*q;w+=q;}float a=exp(s/w);o=vec4(clamp(pow(.42/a,.42),k.x,k.y),a,0.,1.);}`;
const POSTFS = `in vec2 uv;uniform sampler2D srcT,srcB,expT;uniform vec4 gr;uniform vec4 fx;uniform vec3 gLift,gGain;uniform vec4 gMix;uniform float now;out vec4 o;
vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
void main(){vec2 q=uv;vec2 px=1./vec2(textureSize(srcT,0));vec3 c=texture(srcT,q).rgb;
#if FX>0
 // a light pass over jagged edges that multisampling can't see
 vec3 lw=vec3(.3,.6,.1);float lm=log(dot(c,lw)+.05),ln=log(dot(texture(srcT,q-vec2(0.,px.y)).rgb,lw)+.05),ls=log(dot(texture(srcT,q+vec2(0.,px.y)).rgb,lw)+.05),le=log(dot(texture(srcT,q+vec2(px.x,0.)).rgb,lw)+.05),lo=log(dot(texture(srcT,q-vec2(px.x,0.)).rgb,lw)+.05);vec2 dr=vec2(ls-ln,lo-le);float mg=length(dr);if(mg>.30){dr=dr/mg*px;vec3 e=(texture(srcT,q+dr*.6).rgb+texture(srcT,q-dr*.6).rgb)*.5;c=mix(c,e,smoothstep(.30,1.2,mg)*.7);}
#endif
 {vec3 a=texture(srcT,q+vec2(px.x,0.)).rgb,b=texture(srcT,q-vec2(px.x,0.)).rgb,d=texture(srcT,q+vec2(0.,px.y)).rgb,e=texture(srcT,q-vec2(0.,px.y)).rgb,hi=max(max(a,b),max(d,e)),lo=min(min(a,b),min(d,e));c=min(c,hi*1.6+.12);if(fx.z>0.)c=clamp(c+clamp((c*4.-a-b-d-e)*fx.z,-.25,.25),min(c,lo)*.92,max(c,hi)*1.05);}
 if(fx.y>0.)c=mix(c,texture(srcB,q).rgb,fx.y);c*=gMix.x*(fx.w>0.?texture(expT,vec2(.5)).r:1.);c=aces(c*1.35);
 // colour mood of the map: shadows and highlights get their own tint
 float l=dot(c,vec3(.3,.59,.11));c=mix(c,c*gLift,(1.-smoothstep(0.,.55,l)));c=mix(c,c*gGain,smoothstep(.35,1.,l));c=mix(vec3(l),c,gMix.y);c=mix(c,c*c*(3.-2.*c),gMix.z);
 c=pow(clamp(c,0.,1.),vec3(1./2.2));float v=length((uv-.5)*vec2(1.,.92));c*=1.-v*v*v*.62*gr.w;c=(c-.5)*gr.y+.5;l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,gr.z);c=pow(clamp(c,0.,1.),vec3(1./gr.x));c=mix(c,vec3(1.),fx.x);c+=(fract(sin(dot(gl_FragCoord.xy+now,vec2(12.98,78.23)))*43758.5)-.5)/170.;o=vec4(c,1.);}`;
