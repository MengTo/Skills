#version 300 es
precision highp float;
uniform sampler2D uAtlas;
uniform vec2 uFieldSize;
uniform float uTime;
in vec2 vUv; // Upper left is (0,0). Atlas rows follow the decoded PNG.
out vec4 outColor;

float contour(vec2 uv, float t) {
    vec2 halfTexel = 0.5 / uFieldSize;
    uv = clamp(uv, halfTexel, 1.0 - halfTexel);
    vec3 fields = texture(uAtlas, uv * vec2(1.0, 0.5)).rgb;
    float arc = texture(uAtlas, vec2(uv.x, 0.5 + uv.y * 0.5)).r;
    float span = uFieldSize.y * 0.32;
    vec2 letters = (fields.rg * 2.0 - 1.0) * span;
    float grow = smoothstep(0.08, 1.59, t);
    float nearest = min(abs(arc-0.18), min(abs(arc-0.51), abs(arc-0.82)));
    float endDist = max(nearest - grow * 0.18, 0.0) * uFieldSize.x;
    float radius = uFieldSize.y * (0.005 + 0.105 * grow);
    float ribbon = radius - length(vec2(fields.b * span, endDist));
    float letter = mix(letters.y, letters.x, smoothstep(2.55, 3.16, t));
    return mix(ribbon, letter, smoothstep(1.48, 3.12, t));
}

void main() {
    vec2 pixel = 2.0 / uFieldSize;
    float d = contour(vUv, uTime);
    float width = max(0.6, fwidth(d));
    float alpha = smoothstep(-0.5 * width, 0.5 * width, d);
    alpha *= smoothstep(0.08, 0.38, uTime) * (1.0 - smoothstep(6.68, 7.18, uTime));
    // A rounded edge samples different parts of the same studio reflection.
    float dx = 0.25 * (contour(vUv + vec2(pixel.x, 0), uTime) -
                      contour(vUv - vec2(pixel.x, 0), uTime));
    float dy = 0.25 * (contour(vUv + vec2(0, pixel.y), uTime) -
                      contour(vUv - vec2(0, pixel.y), uTime));
    float bevel = 2.5 * exp(-max(d, 0.0) / max(2.0, uFieldSize.y * 0.031));
    vec3 n = normalize(vec3(-dx * bevel, dy * bevel, 1.0));
    vec3 ray = reflect(vec3(0,0,-1), n);
    float h = 0.50 + 0.43 * ray.y + 0.42 * (0.50 - vUv.y) + 0.035 * sin(1.1*uTime + 3.0*vUv.x);
    vec3 chrome = mix(vec3(0.18,0.035,0.14), vec3(0.86,0.22,0.51), smoothstep(0.07,0.35,h));
    chrome = mix(chrome, vec3(0.035,0.052,0.085), smoothstep(0.38,0.46,h));
    chrome = mix(chrome, vec3(0.89,0.94,1.0), smoothstep(0.46,0.53,h));
    chrome = mix(chrome, vec3(0.24,0.42,0.59), smoothstep(0.61,0.97,h));
    float sweep = vUv.x + 0.095 * vUv.y - mix(-0.15,1.28,smoothstep(3.24,4.08,uTime));
    chrome += 0.48 * exp(-sweep*sweep / 0.00040);
    outColor = vec4(chrome, alpha);
}
