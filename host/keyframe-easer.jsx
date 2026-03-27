/*
 * Keyframe Easer - Host ExtendScript
 * Simulates custom bezier easing by inserting intermediate keyframes
 */

function cubicBezier(x, p1x, p1y, p2x, p2y) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    var t = x;
    for (var i = 0; i < 12; i++) {
        var cx = 3.0 * p1x, bx = 3.0 * (p2x - p1x) - cx, ax = 1.0 - cx - bx;
        var curX = ((ax * t + bx) * t + cx) * t;
        var diff = curX - x;
        if (Math.abs(diff) < 1e-8) break;
        var slope = (3.0 * ax * t + 2.0 * bx) * t + cx;
        if (Math.abs(slope) < 1e-8) break;
        t -= diff / slope;
    }
    t = Math.max(0, Math.min(1, t));
    var cy = 3.0 * p1y, by = 3.0 * (p2y - p1y) - cy, ay = 1.0 - cy - by;
    return ((ay * t + by) * t + cy) * t;
}

function getSelectedClips() {
    var seq = app.project.activeSequence;
    if (!seq) return [];
    var clips = [];
    for (var t = 0; t < seq.videoTracks.numTracks; t++) {
        var track = seq.videoTracks[t];
        for (var c = 0; c < track.clips.numItems; c++)
            if (track.clips[c].isSelected()) clips.push(track.clips[c]);
    }
    for (var t = 0; t < seq.audioTracks.numTracks; t++) {
        var track = seq.audioTracks[t];
        for (var c = 0; c < track.clips.numItems; c++)
            if (track.clips[c].isSelected()) clips.push(track.clips[c]);
    }
    return clips;
}

function getKeyframedProperties(clip) {
    var results = [];
    for (var i = 0; i < clip.components.numItems; i++) {
        var comp = clip.components[i];
        for (var p = 0; p < comp.properties.numItems; p++) {
            try {
                var prop = comp.properties[p];
                if (!prop.isTimeVarying()) continue;
                var keys = prop.getKeys();
                if (!keys || keys.length < 2) continue;
                var vType = typeof prop.getValueAtKey(keys[0]);
                if (vType === "string" || vType === "undefined") continue;
                results.push({ compIdx: i, propIdx: p, componentName: comp.displayName,
                    propertyName: prop.displayName, keyCount: keys.length });
            } catch (e) {}
        }
    }
    return results;
}

function listKeyframedProperties() {
    var clips = getSelectedClips();
    if (clips.length === 0) return JSON.stringify({ error: "Please select a clip" });
    var allProps = [];
    for (var c = 0; c < clips.length; c++) {
        var props = getKeyframedProperties(clips[c]);
        for (var i = 0; i < props.length; i++)
            allProps.push({ clipIdx: c, compIdx: props[i].compIdx, propIdx: props[i].propIdx,
                label: props[i].componentName + " > " + props[i].propertyName, keyCount: props[i].keyCount });
    }
    if (allProps.length === 0) return JSON.stringify({ error: "No keyframed properties found" });
    return JSON.stringify({ properties: allProps });
}

function valuesAreEqual(a, b) {
    if (a === b) return true;
    try {
        if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 1e-6;
        if (a instanceof Array && b instanceof Array) {
            if (a.length !== b.length) return false;
            for (var i = 0; i < a.length; i++) if (!valuesAreEqual(a[i], b[i])) return false;
            return true;
        }
        return JSON.stringify(a) === JSON.stringify(b);
    } catch (e) {}
    return false;
}

function interpolateArray(a, b, r) {
    var result = [];
    for (var i = 0; i < a.length; i++) {
        if (a[i] instanceof Array) result.push(interpolateArray(a[i], b[i], r));
        else if (typeof a[i] === "number") result.push(a[i] + (b[i] - a[i]) * r);
        else result.push(a[i]);
    }
    return result;
}

function interpolateValue(a, b, r) {
    if (typeof a === "number") return a + (b - a) * r;
    if (a instanceof Array) return interpolateArray(a, b, r);
    return null;
}

function getSequenceFps(seq) {
    try { var s = seq.getSettings(); if (s && s.videoFrameRate) { var f = parseFloat(s.videoFrameRate); if (f > 0) return f; } } catch (e) {}
    try { if (seq.frameDuration && seq.frameDuration.seconds > 0) return 1.0 / seq.frameDuration.seconds; } catch (e) {}
    try { if (seq.frameDuration && seq.frameDuration.ticks) return 254016000000 / parseInt(seq.frameDuration.ticks); } catch (e) {}
    return 24;
}

function forceRefresh(seq) {
    try {
        var ct = seq.getPlayerPosition();
        seq.setPlayerPosition(String(parseInt(ct.ticks) + 8467200000));
        $.sleep(30);
        seq.setPlayerPosition(ct.ticks);
    } catch (e) {}
}

function applyEasing(paramsJSON) {
    var params;
    try { params = JSON.parse(paramsJSON); } catch (e) { return JSON.stringify({ error: "Failed to parse parameters" }); }
    var clips = getSelectedClips();
    if (clips.length === 0) return JSON.stringify({ error: "Please select a clip" });

    var p1x = params.p1x, p1y = params.p1y, p2x = params.p2x, p2y = params.p2y;
    var applyAll = params.applyAll || false;
    var applied = 0;

    app.enableQE();
    var seq = app.project.activeSequence;
    var fps = getSequenceFps(seq);

    for (var c = 0; c < clips.length; c++) {
        var clip = clips[c];
        var props = [];
        if (applyAll) {
            for (var i = 0; i < clip.components.numItems; i++)
                for (var p = 0; p < clip.components[i].properties.numItems; p++)
                    try { var pr = clip.components[i].properties[p];
                        if (pr.isTimeVarying() && pr.getKeys().length >= 2) props.push(pr); } catch (e) {}
        } else if (c === (params.clipIdx || 0)) {
            try { var pr = clip.components[params.compIdx].properties[params.propIdx]; if (pr) props.push(pr); } catch (e) {}
        }
        for (var pi = 0; pi < props.length; pi++)
            try { if (processProperty(props[pi], p1x, p1y, p2x, p2y, fps)) applied++; } catch (e) {}
    }

    forceRefresh(seq);
    return JSON.stringify({ applied: applied });
}

function processProperty(prop, p1x, p1y, p2x, p2y, fps) {
    var keys = prop.getKeys();
    if (!keys || keys.length < 2) return false;

    var originals = [];
    for (var k = 0; k < keys.length; k++)
        originals.push({ time: keys[k], seconds: keys[k].seconds, value: prop.getValueAtKey(keys[k]) });

    // Remove existing intermediates
    var allKeys = prop.getKeys();
    for (var r = allKeys.length - 1; r >= 0; r--) {
        var rSec = allKeys[r].seconds, isOrig = false;
        for (var o = 0; o < originals.length; o++)
            if (Math.abs(rSec - originals[o].seconds) < 0.0001) { isOrig = true; break; }
        if (!isOrig) try { prop.removeKey(allKeys[r]); } catch (e) {}
    }

    // Insert per-frame keyframes between each pair
    var frameDur = 1.0 / fps;
    for (var k = 0; k < originals.length - 1; k++) {
        var startSec = originals[k].seconds, endSec = originals[k+1].seconds;
        var startVal = originals[k].value, endVal = originals[k+1].value;
        var duration = endSec - startSec;
        if (duration <= 0 || valuesAreEqual(startVal, endVal)) continue;

        var totalFrames = Math.round(duration * fps);
        if (totalFrames <= 1) continue;

        for (var f = 1; f < totalFrames; f++) {
            var ratio = f / totalFrames;
            var newVal = interpolateValue(startVal, endVal, cubicBezier(ratio, p1x, p1y, p2x, p2y));
            if (newVal === null) continue;
            var newTime = new Time();
            newTime.seconds = startSec + f * frameDur;
            try { prop.addKey(newTime); prop.setValueAtKey(newTime, newVal, true); prop.setInterpolationTypeAtKey(newTime, 0); } catch (e) {}
        }
        try { prop.setInterpolationTypeAtKey(originals[k].time, 0); prop.setInterpolationTypeAtKey(originals[k+1].time, 0); } catch (e) {}
    }
    return true;
}

function restoreKeyframes(paramsJSON) {
    var params;
    try { params = JSON.parse(paramsJSON); } catch (e) { return JSON.stringify({ error: "Failed to parse parameters" }); }
    var clips = getSelectedClips();
    if (clips.length === 0) return JSON.stringify({ error: "Please select a clip" });

    var applyAll = params.applyAll || false;
    var restored = 0;
    app.enableQE();
    var seq = app.project.activeSequence;

    for (var c = 0; c < clips.length; c++) {
        var clip = clips[c];
        var props = [];
        if (applyAll) {
            for (var i = 0; i < clip.components.numItems; i++)
                for (var p = 0; p < clip.components[i].properties.numItems; p++)
                    try { var pr = clip.components[i].properties[p];
                        if (pr.isTimeVarying() && pr.getKeys().length > 2) props.push(pr); } catch (e) {}
        } else if (c === (params.clipIdx || 0)) {
            try { var pr = clip.components[params.compIdx].properties[params.propIdx];
                if (pr && pr.getKeys().length > 2) props.push(pr); } catch (e) {}
        }
        for (var pi = 0; pi < props.length; pi++)
            try { if (restoreProperty(props[pi])) restored++; } catch (e) {}
    }

    forceRefresh(seq);
    return JSON.stringify({ restored: restored });
}

function restoreProperty(prop) {
    var keys = prop.getKeys();
    if (!keys || keys.length <= 2) return false;

    var infos = [];
    for (var i = 0; i < keys.length; i++)
        infos.push({ time: keys[i], value: prop.getValueAtKey(keys[i]) });

    // Keep first, last, and keys with same value as neighbor
    var keep = [];
    for (var i = 0; i < infos.length; i++) {
        if (i === 0 || i === infos.length - 1) keep[i] = true;
        else keep[i] = valuesAreEqual(infos[i].value, infos[i-1].value) || valuesAreEqual(infos[i].value, infos[i+1].value);
    }

    var removed = false;
    for (var i = infos.length - 1; i >= 0; i--)
        if (!keep[i]) try { prop.removeKey(infos[i].time); removed = true; } catch (e) {}

    if (removed) {
        var rem = prop.getKeys();
        for (var i = 0; i < rem.length; i++)
            try { prop.setInterpolationTypeAtKey(rem[i], 5); } catch (e) {}
    }
    return removed;
}
