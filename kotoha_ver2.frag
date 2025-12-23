#version 300 es
precision highp float;
precision highp int;

out vec4 fragColor;
uniform float u_time;
uniform vec2 u_resolution;


uvec3 k = uvec3(0x456789abu, 0x6789ab45u, 0x89ab4567u);
uvec2 u = uvec2(1, 2);
const uint UINT_MAX = 0xffffffffu;

uvec2 uhash22(uvec2 n){
    n ^= (n.yx << u);
    n ^= (n.yx >> u);
    n *= k.xy;
    n ^= (n.yx << u);
    return n * k.xy;
}

float hash21(vec2 p){
    uvec2 n = floatBitsToUint(p);
    return float(uhash22(n).x) / float(UINT_MAX);
}

// Perlin Noiseを作る

float gtable2(vec2 lattice, vec2 p){
    uvec2 n = floatBitsToUint(lattice);
    uint ind = uhash22(n).x >> 29;

    float u = 0.92387953 * (ind < 4u ? p.x : p.y);
    float v = 0.38268343 * (ind < 4u ? p.y : p.x);

    return ((ind & 1u) == 0u ? u : -u)
         + ((ind & 2u) == 0u ? v : -v);
}

float pnoise21(vec2 p){
    vec2 n = floor(p);
    vec2 f = fract(p);

    float v[4];
    for(int j = 0; j < 2; j++){
        for(int i = 0; i < 2; i++){
            v[i + 2*j] = gtable2(n + vec2(i, j), f - vec2(i, j));
        }
    }

    f = f * f * f * (10.0 - 15.0 * f + 6.0 * f * f);

    return 0.5 * mix(
        mix(v[0], v[1], f.x),
        mix(v[2], v[3], f.x),
        f.y
    ) + 0.5;
}

// baseとwarp

float base21(vec2 p){
    return pnoise21(p);
}

float warp21(vec2 p, float g){
    float val = 0.0;
    for(int i = 0; i < 4; i++){
        val = base21(p + g * val);
    }
    return val;
}

float marbleLines(float x, float phase){
    float v = abs(sin(15.0 * x + phase));
    return smoothstep(1.4, 0.1, v);
}

vec2 domainWarp(vec2 p, float g){
    float w1 = warp21(p, g);
    float w2 = warp21(p + vec2(5.2, 1.3), g);
    return p + 2.5 * vec2(w1, w2);
}

// ブレンディングする

vec3 blend(float a, float b){
    float time = abs(mod(0.1 * u_time, 2.0) - 1.0);

    vec3 colA = vec3(a, a, 1.0);
    vec3 colB = vec3(0.0, b, b);

    return mix(
        colA,
        colB,
        smoothstep(
            0.5 - 0.5 * time,
            0.5 + 0.5 * time,
            b / (a + b + 1e-5)
        )
    );
}


vec2 toPolar(vec2 p){
    float r = length(p);              // 半径
    float a = atan(p.y, p.x);         // 角度（-PI〜PI）
    a = a / (2.0 * 3.14159265) + 0.5; // 0〜1 に正規化
    return vec2(a, r);
}


void main(){
    vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution.xy)
              / min(u_resolution.x, u_resolution.y);

    //極座標を取って円形にマッピングする
    vec2 polar = toPolar(uv); //極座標

    polar.x *= 11.0; //操作すると模様が変わる
    polar.y *= 6.0;
    polar.x += 0.005 * u_time;

    float g = abs(mod(u_time, 10.0) - 5.0); //時間で歪み増減する

    vec2 p1 = domainWarp(polar, g);
    vec2 p2 = domainWarp(p1 + 0.3 * sin(u_time), g);

    float r = warp21(p2 + vec2( 7.1,  1.7), g);
    float g2 = warp21(p2 + vec2(-2.4,  4.3), g);
    float b = warp21(p2 + vec2( 6.8, -3.2), g);

    r = mix(r, marbleLines(r, 4.0 * polar.x), 0.6);
    g2 = mix(g2, marbleLines(g2, 4.0 * polar.x + 2.0), 0.6);
    b = mix(b, marbleLines(b, 4.0 * polar.x + 4.0), 0.6);

    vec3 col = vec3(r, g2, b);

    col = pow(col, vec3(0.7608, 0.4118, 0.4118));
    col = smoothstep(0.05, 0.95, col);

    fragColor = vec4(col, 1.0);
}
//先生のリアルタイムグラフィックすの数学にあった作品を参考にしました
