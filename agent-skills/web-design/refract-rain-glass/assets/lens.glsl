uniform vec4 glassRects[4],glassContact;
  uniform vec2 glassViewport;
  uniform vec4 pickerRect,pickerTiles[8];
  uniform float pickerReveal;
  vec4 revealedPicker(){
    return vec4(pickerRect.xy+vec2(0.,(1.-pickerReveal)*pickerRect.w),
      pickerRect.z,pickerRect.w*pickerReveal);
  }
  float panelRadius(vec2 halfSize){
    return min(22.,min(halfSize.x,halfSize.y)*.84);
  }
  vec2 glassRay(vec2 uv,vec4 panel,float opacity,out float face,out float returnLight,out vec2 reflectedUV,out vec2 highlights){
    face=0.;returnLight=0.;reflectedUV=uv;highlights=vec2(0.);
    // Evaluate derivatives before the per-control branches. All optical
    // distances below are in CSS pixels, including the antialiased edge.
    float aa=max(.16,.5*fwidth(uv.y)*glassViewport.y);
    vec2 px=uv*glassViewport;
    // Opening the picker suspends the scan. Both share one optical pass.
    bool pickerOpen=pickerRect.z>0.;
    if(pickerOpen)panel=revealedPicker();
    for(int i=0;i<5;i++){
      vec4 rect=panel;
      if(i<4)rect=glassRects[i];
      vec2 halfSize=rect.zw,local=px-rect.xy;
      float radius=i==4?panelRadius(halfSize):min(halfSize.x,halfSize.y);
      if(radius<1.||any(greaterThan(abs(local),halfSize)))continue;
      int contactIndex=i+1;
      bool tile=false;
      if(i==4&&pickerOpen){
        radius=min(27.,halfSize.y);contactIndex=0;
        if(length(max(abs(local)-halfSize+radius,vec2(0.)))>=radius)continue;
        // Only fragments inside the picker need to find a nested lens.
        for(int j=0;j<8;j++){
          vec4 cell=pickerTiles[j];
          vec2 pos=px-cell.xy;
          if(any(greaterThan(abs(pos),cell.zw)))continue;
          if(length(max(abs(pos)-cell.zw+16.,vec2(0.)))>=16.)continue;
          tile=true;radius=16.;local=pos;halfSize=cell.zw;contactIndex=5+j;
          break;
        }
      }
      vec2 spine=max(halfSize-vec2(radius),vec2(0.));
      vec2 edge=local-clamp(local,-spine,spine);
      float dist=length(edge),inset=radius-dist;
      if(inset<=0.)continue;
      float lip=clamp(radius*.50,8.,16.);
      float shoulder=clamp(1.-inset/lip,0.,1.);
      vec2 lightPoint=(glassContact.xy*2.-1.)*halfSize;
      vec2 delta=local-lightPoint;
      float reach=radius*1.12;
      float nearTouch=contactIndex>0&&glassContact.z==float(contactIndex)?exp(-dot(delta,delta)/(reach*reach)):0.;
      float press=nearTouch*glassContact.w;
      vec2 outward=edge/max(dist,.0001);
      // Blend into the flat face with a horizontal tangent. A steep
      // final millimetre magnifies the backdrop inside the polished lip.
      float slope=shoulder*shoulder*(2.30-1.31*shoulder);
      vec3 normal=vec3(outward*slope,sqrt(1.-slope*slope));
      // Thumb pressure slightly flattens the near lip and dimples the face.
      normal.xy=normal.xy*(1.-.23*press)-delta/reach*.38*press;
      normal=normalize(normal);
      vec3 ray=refract(vec3(0.,0.,-1.),normal,1./1.46);
      float coverage=smoothstep(0.,2.*aa,inset);
      if(i==4&&!pickerOpen)coverage*=opacity*smoothstep(1.,11.,radius);
      float thickness=lip*((tile?1.38:2.08)+.41*nearTouch-.33*press);
      vec2 offset=thickness*ray.xy/max(.15,-ray.z);
      float fresnel=.04+.96*pow(1.-normal.z,5.);
      float band=exp(-pow(abs(inset-1.45)/.92,2.));
      float inner=exp(-pow(abs(inset-3.2)/1.55,2.));
      vec2 light=normalize(vec2(-.56,.83)+.34*nearTouch*lightPoint/halfSize);
      float incidence=dot(outward,light);
      float key=pow(max(0.,incidence),3.);
      float reverse=pow(max(0.,-incidence),5.);
      // A cool inner shadow separates the two reflected strips. The
      // moving light follows a fingertip without moving the DOM labels.
      highlights=coverage*vec2(band*(.014+.23*key+.15*reverse+.15*nearTouch)
        +inner*(.044*reverse+.035*nearTouch),inner*(.02+.074*key)+band*.045*(1.-abs(incidence)));
      face=coverage*smoothstep(.3,lip*.50,inset)*(i>=2?-1.:1.);
      // The enclosing smoked pane continues underneath the tile bevels.
      if(tile)face=-1.;
      returnLight=coverage*shoulder*(.10+fresnel*.34+.075*band);
      reflectedUV=clamp(uv+outward*(3.+lip*(1.+shoulder))/glassViewport,0.,1.);
      return clamp(uv+offset*coverage/glassViewport,0.,1.);
    }
    return uv;
  }
