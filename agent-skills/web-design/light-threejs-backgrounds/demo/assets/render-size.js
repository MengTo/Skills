export function resizeScene(renderer,width,height){
  const scale=Math.min(1.5,devicePixelRatio,Math.sqrt(2800000/(width*height)),renderer.capabilities.maxTextureSize/Math.max(width,height));
  renderer.setDrawingBufferSize(width,height,scale);
}
