'use strict';
// The pixel dining room (the page background), shared by the home page and the coin pages.
// The class keeps the name Cave so the pages need no wiring change: same options (bears, ambient, glow, fps).
(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rng(seed){var a=seed>>>0;return function(){a=(a+0x6d2b79f5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
  var LEAF=['#c8461c','#e07b2a','#e8b13a','#a8452a','#d9822b'];
  // The page background: a warm dining room on Thanksgiving evening. Autumn leaves drift past the window, a pumpkin
  // bounces above its basket, a pie steams on the table, and a little turkey keeps watch by the pilgrim hat.
  function Cave(canvas,opts){
    var scale=0,w=0,h=0,ctx=canvas.getContext('2d'),base=null,fall=null,stars=[],fx=0,fy=0,ly=0,floorY=0,t0=0,raf=0,last=0,self=this,leaves=[];
    function R(c,x,y,ww,hh,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(ww)),Math.max(1,Math.round(hh)))}
    function ell(c,cx,cy,rx,ry,col){c.fillStyle=col;for(var y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++){var dy=(y+.5-cy)/ry;if(dy*dy>1)continue;var dx=Math.sqrt(1-dy*dy)*rx;c.fillRect(Math.round(cx-dx),y,Math.max(1,Math.round(dx*2)),1)}}
    function leaf(c,x,y,col){R(c,x,y+1,3,2,col);R(c,x+1,y,1,1,col)}
    function size(){
      var vw=canvas.clientWidth||window.innerWidth,vh=canvas.clientHeight||window.innerHeight;
      scale=vw>900?4:3;w=Math.max(80,Math.ceil(vw/scale));h=Math.max(80,Math.ceil(vh/scale));canvas.width=w;canvas.height=h;
      floorY=Math.round(h*.74);fx=Math.round(w*.5);var tableTop=floorY-Math.round(h*.09);fy=tableTop;ly=tableTop-Math.round(h*.11);
      var oc=document.createElement('canvas');oc.width=w;oc.height=h;var c=oc.getContext('2d'),r=rng(11);
      // wallpaper: warm clay stripes with little autumn leaves
      for(var y=0;y<floorY;y++)for(var x=0;x<w;x++){var st=((x/6)|0)%2,n=r()*.08,k=1+n+(st?.05:0);c.fillStyle='rgb('+(112*k|0)+','+(68*k|0)+','+(40*k|0)+')';c.fillRect(x,y,1,1)}
      for(var gy=8,row=0;gy<floorY-20;gy+=18,row++)for(var gx=(row%2?14:4);gx<w;gx+=26)leaf(c,gx,gy,row%2?'#b8661f':'#a8452a');
      // wood panelling and skirting
      var wt=floorY-Math.round(h*.13);R(c,0,wt,w,floorY-wt,'#5a361e');for(var px=0;px<w;px+=Math.round(w/12)+4){R(c,px,wt+3,1,floorY-wt-5,'#3f2412')}
      R(c,0,wt,w,2,'#8a5530');R(c,0,floorY-3,w,3,'#9a6236');
      // floor boards
      for(var fy2=floorY;fy2<h;fy2++){for(var fx2=0;fx2<w;fx2++){var pl=Math.floor((fy2-floorY)/9),sm=((fx2+pl*37)%53)===0,nn=r()*.1,kk=(sm?.7:1)*(1+nn);c.fillStyle='rgb('+(118*kk|0)+','+(76*kk|0)+','+(44*kk|0)+')';c.fillRect(fx2,fy2,1,1)}if((fy2-floorY)%9===0)R(c,0,fy2,w,1,'#4a2c18')}
      // the rug
      var ryc=floorY+Math.round((h-floorY)*.52),rrx=Math.round(w*.3),rry=Math.round((h-floorY)*.36);
      ell(c,fx,ryc,rrx,rry,'#5a2012');ell(c,fx,ryc,rrx*.92,rry*.88,'#a8451f');ell(c,fx,ryc,rrx*.7,rry*.66,'#e0b25a');ell(c,fx,ryc,rrx*.6,rry*.56,'#8f3a1a');
      // the window: dusk over an autumn tree, with rust curtains tied back in gold
      var wx=Math.round(w*.07),wy=Math.round(h*.11),ww=Math.round(w*.17),wh=Math.round(h*.3);
      R(c,wx-3,wy-3,ww+6,wh+6,'#9a6236');
      for(var sy=0;sy<wh;sy++){var q=sy/wh;R(c,wx,wy+sy,ww,1,'rgb('+(58+170*q|0)+','+(40+86*q|0)+','+(86-40*q|0)+')')}
      ell(c,wx+ww*.7,wy+wh*.55,Math.max(7,ww*.26),Math.max(6,ww*.22),'#b5461c');ell(c,wx+ww*.55,wy+wh*.62,Math.max(6,ww*.22),Math.max(5,ww*.18),'#e07b2a');ell(c,wx+ww*.82,wy+wh*.66,Math.max(5,ww*.16),Math.max(4,ww*.14),'#e8b13a');
      R(c,wx+ww*.66,wy+wh*.7,Math.max(2,ww*.05),wh*.3,'#3f2412');
      R(c,wx+ww/2-1,wy,2,wh,'#9a6236');R(c,wx,wy+wh*.55,ww,2,'#9a6236');R(c,wx-3,wy+wh-1,ww+6,4,'#b87a44');
      R(c,wx-6,wy-4,Math.round(ww*.2),wh+10,'#a8451f');R(c,wx+ww-Math.round(ww*.2)+6,wy-4,Math.round(ww*.2),wh+10,'#a8451f');R(c,wx-8,wy-6,ww+16,3,'#b87a44');
      R(c,wx-6,wy+Math.round(wh*.6),Math.round(ww*.2),2,'#e0b25a');R(c,wx+ww-Math.round(ww*.2)+6,wy+Math.round(wh*.6),Math.round(ww*.2),2,'#e0b25a');
      leaves=[];for(var s=0;s<14;s++)leaves.push({x:wx+2+r()*(ww-4),y:wy+r()*wh,v:.3+r()*.7,dx:.2+r()*.5,c:LEAF[s%LEAF.length]});
      stars=[wx,wy,ww,wh];
      // frames: a pumpkin and a turkey
      var f1x=Math.round(w*.34),f1y=Math.round(h*.13);R(c,f1x,f1y,18,15,'#9a6236');R(c,f1x+2,f1y+2,14,11,'#ecd9a8');ell(c,f1x+9,f1y+8,5,3.5,'#e07b2a');R(c,f1x+8,f1y+3,2,2,'#3f8a3a');R(c,f1x+6,f1y+7,1,2,'#3f2412');R(c,f1x+11,f1y+7,1,2,'#3f2412');R(c,f1x+7,f1y+10,4,1,'#3f2412');
      var f2x=Math.round(w*.63),f2y=Math.round(h*.17);R(c,f2x,f2y,18,13,'#9a6236');R(c,f2x+2,f2y+2,14,9,'#ecd9a8');R(c,f2x+4,f2y+4,2,4,'#c8461c');R(c,f2x+6,f2y+3,2,5,'#e07b2a');R(c,f2x+8,f2y+3,2,5,'#e8b13a');R(c,f2x+10,f2y+4,2,4,'#e07b2a');ell(c,f2x+8,f2y+8,3,2,'#8a4a1c');R(c,f2x+7,f2y+10,1,1,'#e0a030');R(c,f2x+10,f2y+10,1,1,'#e0a030');
      // a shelf with little gourds and a candle
      var shx=Math.round(w*.43),shy=Math.round(h*.4),shw=Math.round(w*.15);R(c,shx,shy,shw,3,'#9a6236');
      ell(c,shx+8,shy-3,4,3.2,'#e07b2a');R(c,shx+7,shy-8,2,2,'#3f8a3a');ell(c,shx+17,shy-2.5,3.2,2.6,'#e8b13a');R(c,shx+16,shy-6,2,1,'#3f8a3a');ell(c,shx+25,shy-3,3.6,3,'#5f8a3a');R(c,shx+24,shy-7,2,1,'#3f2412');
      R(c,shx+shw-12,shy-8,5,8,'#f0e0b8');R(c,shx+shw-10,shy-11,1,3,'#ffd36a');
      // the stand by the right wall, with a pilgrim hat
      var tx=Math.round(w*.84),top=Math.round(h*.4);R(c,tx-9,floorY-3,18,5,'#5a361e');R(c,tx-1,top,3,floorY-top,'#9a6236');R(c,tx-6,top,13,3,'#9a6236');
      R(c,tx-7,top-3,15,3,'#1f1812');R(c,tx-4,top-12,9,9,'#1f1812');R(c,tx-4,top-5,9,2,'#e0b25a');R(c,tx-1,top-5,3,2,'#fff1c0');
      // the pumpkin basket on the floor (the pumpkin buddy bounces above it)
      var bx=Math.round(w*.27),by=floorY+Math.round((h-floorY)*.5),bw2=Math.round(w*.07);
      ell(c,bx,by+3,bw2+2,Math.round(bw2*.35)+2,'#2a160a');R(c,bx-bw2,by-Math.round(bw2*.8),bw2*2,Math.round(bw2*.8)+2,'#9a6236');for(var bs=0;bs<bw2*2;bs+=4)R(c,bx-bw2+bs,by-Math.round(bw2*.8),1,Math.round(bw2*.8)+2,'#5a361e');R(c,bx-bw2,by-Math.round(bw2*.8),bw2*2,2,'#c98a52');
      ell(c,bx-bw2*.5,by-Math.round(bw2*.85),bw2*.55,bw2*.4,'#e07b2a');ell(c,bx+bw2*.5,by-Math.round(bw2*.85),bw2*.55,bw2*.4,'#c8461c');
      // a pumpkin pie and a corn cob on the floor mat
      var bwx=Math.round(w*.63),bwy=floorY+Math.round((h-floorY)*.7);
      ell(c,bwx,bwy,10,4,'#cdb27a');ell(c,bwx,bwy-1,9,3.2,'#a8642a');ell(c,bwx,bwy-1,7,2.4,'#d9741f');ell(c,bwx-2,bwy-3,2.5,1.5,'#fff3dc');
      R(c,bwx+14,bwy-3,8,4,'#e8b13a');R(c,bwx+14,bwy-3,8,1,'#f4d070');R(c,bwx+21,bwy-4,3,5,'#6a8a3a');
      // a side table and the lamp
      R(c,fx-12,fy,24,3,'#9a6236');R(c,fx-10,fy+3,3,floorY-fy,'#5a361e');R(c,fx+7,fy+3,3,floorY-fy,'#5a361e');R(c,fx-9,fy+Math.round((floorY-fy)*.6),18,2,'#5a361e');
      R(c,fx-1,fy-Math.round(h*.06),3,Math.round(h*.06),'#c9a05a');R(c,fx-4,fy-3,9,3,'#c9a05a');
      var sw=Math.round(w*.05);for(var sy3=0;sy3<Math.round(h*.06);sy3++){var half=sw*.5+sy3*.55;R(c,fx-half,ly+sy3,half*2,1,'#ffd08a')}
      base=oc;
      fall=new Float32Array(w*h);var sig=Math.max(w,h)*.5;
      for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++){var dx=(xx-fx)/(sig*1.1),dy=(yy-ly)/(sig*.9);fall[yy*w+xx]=Math.exp(-(dx*dx+dy*dy)*2.0)}
    }
    // a happy pumpkin above the basket: it bounces and blinks
    function pumpkin(c,t){
      var bx=Math.round(w*.27),cy=floorY-Math.round(h*.2),u=Math.max(5,Math.round(w*.04)),bob=Math.round(Math.abs(Math.sin(t*2.2))*-3);
      ell(c,bx,cy+bob,u*1.7,u*1.25,'#e07b2a');ell(c,bx-u*.8,cy+bob+1,u*.9,u*1.15,'#c8641c');ell(c,bx+u*.8,cy+bob+1,u*.9,u*1.15,'#c8641c');ell(c,bx,cy+bob,u*.9,u*1.2,'#f0903a');
      R(c,bx-1,cy+bob-u*1.5,3,3,'#3f8a3a');R(c,bx+1,cy+bob-u*1.7,3,1,'#3f8a3a');
      var blink=(t%5)>4.8;R(c,bx-u*.8,cy+bob-1,2,blink?1:3,'#2a160a');R(c,bx+u*.5,cy+bob-1,2,blink?1:3,'#2a160a');
      R(c,bx-u*.5,cy+bob+u*.5,1,1,'#2a160a');R(c,bx-u*.4,cy+bob+u*.5+1,u*.8+1,1,'#2a160a');R(c,bx+u*.4+1,cy+bob+u*.5,1,1,'#2a160a');
    }
    // the little turkey by the pilgrim hat: a fan of feathers that sways
    function turkey(c,t){
      var tx=Math.round(w*.84),gy=floorY+2,u=Math.max(5,Math.round(w*.035)),sway=Math.round(Math.sin(t*1.4)*1),fan=['#b5461c','#d9822b','#e8b13a','#d9822b','#b5461c'];
      for(var k=0;k<5;k++){var a=-1.2+k*.6,fx2=tx+sway+Math.sin(a)*u*1.5,fy2=gy-u*2.2-Math.cos(a)*u*1.7;R(c,fx2-u*.35,fy2-u*.9,Math.max(2,u*.7),Math.max(4,u*1.8),fan[k])}
      ell(c,tx+sway,gy-u*1.4,u*1.05,u*1.1,'#8a4a1c');ell(c,tx+sway,gy-u*1.2,u*.7,u*.8,'#a8642a');
      ell(c,tx+sway+u*.5,gy-u*2.9,u*.45,u*.5,'#a8642a');R(c,tx+sway+u*.85,gy-u*2.9,2,2,'#e0a030');R(c,tx+sway+u*.8,gy-u*2.5,1,2,'#c8233a');
      var blink=(t%6)>5.8;R(c,tx+sway+u*.5,gy-u*3,1,blink?1:2,'#1d1d2e');
      R(c,tx+sway-u*.4,gy-u*.4,1,u*.5,'#e0a030');R(c,tx+sway+u*.4,gy-u*.4,1,u*.5,'#e0a030');
    }
    function frame(ts){
      if(!ctx)return;
      var t=(ts-t0)/1000;
      if(!frame.buf||frame.buf.width!==w||frame.buf.height!==h){frame.buf=document.createElement('canvas');frame.buf.width=w;frame.buf.height=h}
      var bc=frame.buf.getContext('2d');bc.drawImage(base,0,0);
      pumpkin(bc,t);turkey(bc,t);
      // autumn leaves drifting past the window
      var wx=stars[0],wy=stars[1],ww=stars[2],wh=stars[3];
      leaves.forEach(function(q){q.y+=q.v;q.x+=q.dx*Math.sin(t*1.5+q.v*9);if(q.y>wy+wh||q.x>wx+ww-1||q.x<wx+1){q.y=wy;q.x=wx+2+Math.random()*(ww-4)}R(bc,q.x,q.y,2,2,q.c)});
      // steam off the pie
      var pbx=Math.round(w*.63),pby=floorY+Math.round((h-floorY)*.7);
      for(var sk=0;sk<3;sk++){var sp=((t*.5+sk*.33)%1);R(bc,pbx-3+sk*3+Math.round(Math.sin(t*2+sk)*1.5),pby-5-sp*9,1,2,'rgba(255,240,210,'+(.5*(1-sp))+')')}
      var img=bc.getImageData(0,0,w,h),d=img.data;
      var fl=.92+.05*Math.sin(t*2.1)+.03*Math.sin(t*5.3+1.3)+(Math.random()-.5)*.02,amb=opts.ambient*1.15;
      for(var p=0,n=w*h;p<n;p++){var g=fall[p]*fl*opts.glow,o=p*4;
        d[o]=Math.min(255,d[o]*(amb*1.05+g*1.3));d[o+1]=Math.min(255,d[o+1]*(amb*1.0+g*1.05));d[o+2]=Math.min(255,d[o+2]*(amb*.92+g*.8))}
      ctx.putImageData(img,0,0);
      ell(ctx,fx,ly+Math.round(h*.03),Math.round(w*.03),Math.round(h*.03),'rgba(255,214,140,.45)');
    }
    function loop(ts){raf=requestAnimationFrame(loop);if(ts-last<(opts.fps?1000/opts.fps:33))return;last=ts;frame(ts)}
    this.start=function(){size();t0=performance.now();if(reduce){frame(t0+1500);return}
      window.addEventListener('resize',self.resize);raf=requestAnimationFrame(loop)};
    this.stop=function(){cancelAnimationFrame(raf);raf=0;window.removeEventListener('resize',self.resize)};
    this.resize=function(){size()};
  }

  /* ---------- the 2D intro for slow devices: an autumn park where a pumpkin and a turkey chase each other ---------- */
  function Matrix(canvas,opts){
    var w=0,h=0,ctx=canvas.getContext('2d'),t0=0,raf=0,last=0,self=this,rd=rng(5),fl=[],tr=[];
    function size(){
      var vw=canvas.clientWidth||window.innerWidth,vh=canvas.clientHeight||window.innerHeight,scale=vw>900?4:3;
      w=Math.max(80,Math.ceil(vw/scale));h=Math.max(80,Math.ceil(vh/scale));canvas.width=w;canvas.height=h;
      fl=[];for(var i=0;i<Math.round(w/5);i++)fl.push({x:rd()*w,y:.5+rd()*.5,c:LEAF[i%LEAF.length]});
      tr=[];for(var k=0;k<Math.ceil(w/46)+1;k++)tr.push({x:k*46+rd()*18,s:.8+rd()*.5,c:k%3})}
    // a pumpkin (blob) and a turkey. dir is the way they face; step swaps the feet.
    function friend(c,x,gy,dir,blob,col,dk,step,t){
      var f=function(rx,ry,rw,rh,cl){c.fillStyle=cl;c.fillRect(Math.round(x+dir*rx-(dir<0?rw-1:0)),gy+ry,rw,rh)};
      if(blob){f(-9,-9,18,9,col);f(-7,-12,14,4,col);f(-4,-14,8,3,col);f(-10,-1,20,2,dk);f(-1,-12,1,11,dk);f(-1,-18,3,4,'#3f8a3a');
        f(-5,-8,2,2,'#2a160a');f(3,-8,2,2,'#2a160a');f(-4,-4,1,1,'#2a160a');f(-3,-3,6,1,'#2a160a');f(3,-4,1,1,'#2a160a')}
      else{var a=step?1:0;
        f(-13,-20,3,11,'#b5461c');f(-10,-24,3,14,'#d9822b');f(-7,-26,3,15,'#e8b13a');f(-4,-24,3,14,'#d9822b');
        f(-6,-13,12,10,'#8a4a1c');f(-4,-11,8,7,'#a8642a');f(3,-19,5,7,'#a8642a');f(8,-17,2,2,'#e0a030');f(7,-14,1,3,'#c8233a');f(6,-18,1,1,'#222');
        f(-3,-3+a,2,3-a,'#e0a030');f(2,-4+(1-a),2,4-(1-a),'#e0a030')}
    }
    function tree(c,x,gy,s,k){var cols=[['#b5461c','#d9822b','#e8b13a'],['#c8641c','#e8b13a','#f0d070'],['#8a2f14','#c8461c','#e07b2a']][k];
      c.fillStyle='#4a3020';c.fillRect(x-2,gy-Math.round(16*s),4,Math.round(16*s));
      c.fillStyle=cols[0];c.fillRect(x-Math.round(10*s),gy-Math.round(30*s),Math.round(20*s),Math.round(12*s));c.fillStyle=cols[1];c.fillRect(x-Math.round(7*s),gy-Math.round(38*s),Math.round(14*s),Math.round(10*s));c.fillStyle=cols[2];c.fillRect(x-Math.round(4*s),gy-Math.round(43*s),Math.round(8*s),Math.round(7*s))}
    function frame(ts){
      if(!ctx)return;var t=(ts-t0)/1000;
      ctx.fillStyle='#e9a560';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#f4c585';ctx.fillRect(0,Math.round(h*.4),w,Math.round(h*.12));
      for(var c=0;c<4;c++){var cx=Math.round(((t*(3+c)+c*w*.3)%(w+60))-30),cy=Math.round(h*(.12+c*.07));ctx.fillStyle='#f6d6a4';ctx.fillRect(cx,cy,30,6);ctx.fillRect(cx+5,cy-3,16,4)}
      var hy=Math.round(h*.58);ctx.fillStyle='#8a7a32';ctx.fillRect(0,hy,w,h-hy);
      for(var s=0;s<w;s+=16){ctx.fillStyle=(s/16|0)%2?'#96842f':'#8a7a32';ctx.fillRect(s,hy,8,h-hy)}
      tr.forEach(function(q){tree(ctx,Math.round(q.x),hy+2,q.s,q.c)});
      ctx.fillStyle='#b58a58';ctx.fillRect(0,Math.round(h*.8),w,Math.round(h*.06));
      fl.forEach(function(q){var y=Math.round(hy+6+q.y*(h-hy-10));ctx.fillStyle=q.c;ctx.fillRect(Math.round(q.x)-1,y+Math.round(Math.sin(t*2+q.x)),3,2)});
      for(var rI=0;rI<Math.round(w/6);rI++){var rx=((rI*37+Math.sin(t*1.3+rI)*6)%w+w)%w,ry=((t*24+rI*23)%h);ctx.fillStyle=LEAF[rI%LEAF.length];ctx.fillRect(rx,ry,2,2)}
      // two chases on two lanes. They run out to the right, turn, and the chaser and the chased swap.
      [[.8,.09,0],[.9,.075,.37]].forEach(function(ln,i){
        var gy=Math.round(h*ln[0]),ph=(t*ln[1]+ln[2])%1,fwd=ph<.5,k=fwd?ph*2:(1-ph)*2,e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
        var L=14,R=w-32,lead=Math.round(Math.min(w*.18,26)),x1=L+(R-L)*e,dir=fwd?1:-1,step=((t*10+i)%1)<.5;
        var x2=x1-dir*lead,a=i%2?x1:x2,b=i%2?x2:x1; // a: the turkey, b: the pumpkin
        friend(ctx,Math.round(a),gy,dir,false,'#a8642a','#8a4a1c',step,t);
        friend(ctx,Math.round(b),gy,dir,true,i%2?'#f0903a':'#e07b2a','#b8561a',!step,t)})
    }
    function loop(ts){raf=requestAnimationFrame(loop);if(ts-last<(opts&&opts.fps?1000/opts.fps:33))return;last=ts;frame(ts)}
    this.start=function(){size();t0=performance.now();
      if(reduce){frame(t0+3500);return}
      window.addEventListener('resize',self.resize);raf=requestAnimationFrame(loop)};
    this.stop=function(){cancelAnimationFrame(raf);raf=0;window.removeEventListener('resize',self.resize)};
    this.resize=function(){size()};
  }

  window.Matrix=Matrix;

  window.Cave=Cave;window.caveReduce=reduce;
})();
