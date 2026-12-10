// Sample a display-encoded scene texture AFTER tone mapping. Return display RGB.
// pixel, center and viewport use CSS pixels with the origin at bottom left.
vec3 controlLens(sampler2D sceneTex, vec2 pixel, vec2 viewport,
                 vec2 center, vec2 halfSize, float cornerRadius) {
    vec2 uv = pixel / viewport;
    vec3 scene = texture2D(sceneTex, uv).rgb;
    float r = min(cornerRadius, min(halfSize.x, halfSize.y));
    vec2 p = pixel - center;
    vec2 q = abs(p) - halfSize + r;
    float inset = r - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0);
    if (inset <= 0.0) return scene;
    vec2 nearest = clamp(p, -halfSize + r, halfSize - r);
    vec2 delta = p - nearest;
    vec2 outward = delta / max(length(delta), 0.001);
    vec2 tangent = vec2(-outward.y, outward.x);
    float lip = clamp(0.67 * r, 8.0, 18.0);
    float bevel = 1.0 - smoothstep(0.0, lip, inset);
    float slope = 0.94 * bevel;
    vec3 normal = vec3(outward * slope, sqrt(1.0 - slope * slope));
    vec3 ray = refract(vec3(0., 0., -1.), normal, 1.0 / 1.46);
    vec2 bend = uv + lip * 2.55 * ray.xy / max(0.15, -ray.z) / viewport;
    vec2 fringe = 3.0 * bevel * bevel * outward / viewport;
    vec3 bent = vec3(texture2D(sceneTex, bend + fringe).r,
                     texture2D(sceneTex, bend).g, texture2D(sceneTex, bend - fringe).b);
    vec3 glass = mix(bent, vec3(0.027), mix(0.47, 0.70, 1.0 - bevel));
    vec2 probe = uv + outward * (inset + 12.0) / viewport;
    vec2 spread = tangent * 8.0 / viewport;
    vec3 incident = (2.0 * texture2D(sceneTex, probe).rgb
                         + texture2D(sceneTex, probe + spread).rgb
                         + texture2D(sceneTex, probe - spread).rgb) * 0.25;
    float peak = max(incident.r, max(incident.g, incident.b));
    vec3 tint = mix(vec3(1.), incident / max(peak, 0.001), 0.6);
    float sweep = pow(max(0.0, dot(p / max(length(p), 0.001), vec2(-0.6, 0.8))), 2.);
    float pin = 1.0 - smoothstep(0.15, 1.0, abs(inset - 1.05));
    glass = mix(glass, tint * (0.24 + 0.14 * sweep + 0.29 * peak / (peak + 0.32)), pin);
    return mix(scene, glass, smoothstep(0.0, 0.8, inset));
}
