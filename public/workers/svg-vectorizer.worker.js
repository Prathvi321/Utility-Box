// Web Worker for client-side Image-to-SVG vectorization using pinned Pyodide
const PYODIDE_VERSION = '0.26.4';
const PYODIDE_BASE_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodide = null;
let initPromise = null;

const PYTHON_PIPELINE = `
import io
import gc
import json
import numpy as np
import cv2
from PIL import Image
from scipy.ndimage import gaussian_filter1d
from sklearn.cluster import MiniBatchKMeans

# --- fit.py (adapted to scale thresholds with S and support corner_angle) ---
def bez(c, t):
    t = t[:, None]
    u = 1 - t
    return u**3 * c[0] + 3 * u * u * t * c[1] + 3 * u * t * t * c[2] + t**3 * c[3]

def unit(v):
    return v / (np.linalg.norm(v) + 1e-9)

def fit(p, t1, t2, tol, out):
    L = np.linalg.norm(p[-1] - p[0])
    if len(p) < 4:
        out.append([p[0], p[0] + t1 * L / 3, p[-1] + t2 * L / 3, p[-1]])
        return
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    if s[-1] < 1e-9:
        return
    t = s / s[-1]
    for it in range(4):
        u = 1 - t
        A1 = (3 * u * u * t)[:, None] * t1
        A2 = (3 * u * t * t)[:, None] * t2
        r = p - ((u**3 + 3 * u * u * t)[:, None] * p[0] + (3 * u * t * t + t**3)[:, None] * p[-1])
        M = np.array([[(A1 * A1).sum(), (A1 * A2).sum()], [(A1 * A2).sum(), (A2 * A2).sum()]])
        v = np.array([(A1 * r).sum(), (A2 * r).sum()])
        try:
            a, b = np.linalg.solve(M, v)
        except np.linalg.LinAlgError:
            a = b = s[-1] / 3
        if a < 1e-3 or b < 1e-3 or a > s[-1] or b > s[-1]:
            a = b = L / 3
        c = np.array([p[0], p[0] + a * t1, p[-1] + b * t2, p[-1]])
        e = np.linalg.norm(bez(c, t) - p, axis=1)
        if e.max() < tol:
            out.append(c)
            return
        # Newton reparameterisation
        d1 = 3 * np.diff(c, axis=0)
        d2 = 2 * np.diff(d1, axis=0)
        u = 1 - t
        q = bez(c, t) - p
        q1 = np.outer(u * u, d1[0]) + np.outer(2 * u * t, d1[1]) + np.outer(t * t, d1[2])
        q2 = np.outer(u, d2[0]) + np.outer(t, d2[1])
        den = (q1 * q1).sum(1) + (q * q2).sum(1)
        t = np.clip(t - (q * q1).sum(1) / np.where(abs(den) < 1e-9, 1, den), 0, 1)
        t[0] = 0
        t[-1] = 1
    k = int(np.clip(e.argmax(), 2, len(p) - 3)) if len(p) > 5 else len(p) // 2
    tm = unit(p[max(k - 3, 0)] - p[min(k + 3, len(p) - 1)])
    fit(p[:k + 1], t1, tm, tol, out)
    fit(p[k:], -tm, t2, tol, out)

def path(mask, S, tol=2.6, corner_angle=35.0, min_area_orig=20.0):
    cs, _ = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    D = ''
    scale = S / 4.0
    min_n = max(10, int(round(40 * scale)))
    min_area = min_area_orig * S * S
    sigma_1d = max(0.8, 2.0 * scale)
    w = max(4, int(round(12 * scale)))
    m_tan = max(3, int(round(8 * scale)))
    tol_scaled = tol * scale
    line_dev = 1.5 * scale

    for c in cs:
        p = c[:, 0].astype(float)
        n = len(p)
        if n < min_n or cv2.contourArea(c) < min_area:
            continue
        p = gaussian_filter1d(p, sigma_1d, axis=0, mode='wrap')
        a = p - np.roll(p, w, 0)
        b = np.roll(p, -w, 0) - p
        ang = np.degrees(np.abs(np.arctan2(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0], (a * b).sum(1))))
        cor = []
        for i in np.argsort(-ang):
            if ang[i] < corner_angle:
                break
            if all(min(abs(i - j), n - abs(i - j)) > w for j in cor):
                cor.append(int(i))
        if len(cor) < 2:
            c0 = cor[0] if cor else 0
            cor = sorted(set(cor + [c0, (c0 + n // 2) % n]))
        cor = sorted(cor)
        # restore sharp tips softened by the pre-smoothing
        raw = c[:, 0].astype(float)
        for i in cor:
            p[i] = raw[i]
        f = lambda v: f'{round(v[0] / S, 1):g} {round(v[1] / S, 1):g}'
        D += 'M' + f(p[cor[0]])
        for k, i in enumerate(cor):
            j = cor[(k + 1) % len(cor)]
            seg = p[np.arange(i, i + ((j - i) % n or n) + 1) % n]
            m = min(m_tan, len(seg) - 1)
            out = []
            fit(seg, unit(seg[m] - seg[0]), unit(seg[-1 - m] - seg[-1]), tol_scaled, out)
            for q in out:
                ch = q[3] - q[0]
                L = np.linalg.norm(ch) + 1e-9
                dev = max(abs(ch[0] * (x - q[0])[1] - ch[1] * (x - q[0])[0]) / L for x in q[1:3])
                D += ('L' + f(q[3])) if dev < line_dev else 'C' + ' '.join(f(x) for x in q[1:])
        D += 'Z'
    return D


def rgb_to_hex(rgb):
    return '#{:02x}{:02x}{:02x}'.format(int(rgb[0]), int(rgb[1]), int(rgb[2]))


def merge_near_identical_colors(centers_rgb, counts, merge_delta_e):
    """Merge clusters whose perceptual Lab distance is below merge_delta_e."""
    if len(centers_rgb) <= 1:
        return centers_rgb

    # Convert RGB centers (N, 3) uint8 to CIE Lab float32
    lab = cv2.cvtColor(centers_rgb.reshape(1, -1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)
    # OpenCV Lab: L in [0,255] (scaled from 0..100), a,b in [0,255] (centered at 128)
    lab[:, 0] *= (100.0 / 255.0)
    lab[:, 1] -= 128.0
    lab[:, 2] -= 128.0

    n = len(centers_rgb)
    active = [True] * n
    weights = counts.astype(np.float64).copy()
    rgb_f = centers_rgb.astype(np.float64).copy()

    # Sort by descending count so smaller clusters merge into larger ones
    order = np.argsort(-weights)
    for idx_i in range(n):
        i = int(order[idx_i])
        if not active[i]:
            continue
        for idx_j in range(idx_i + 1, n):
            j = int(order[idx_j])
            if not active[j]:
                continue
            de = np.linalg.norm(lab[i] - lab[j])
            if de < merge_delta_e:
                w_tot = weights[i] + weights[j]
                if w_tot > 0:
                    rgb_f[i] = (rgb_f[i] * weights[i] + rgb_f[j] * weights[j]) / w_tot
                weights[i] = w_tot
                active[j] = False
                # Recompute Lab for merged center i
                c_u8 = np.clip(np.round(rgb_f[i]), 0, 255).astype(np.uint8).reshape(1, 1, 3)
                l_new = cv2.cvtColor(c_u8, cv2.COLOR_RGB2LAB).reshape(3).astype(np.float32)
                lab[i, 0] = l_new[0] * (100.0 / 255.0)
                lab[i, 1] = l_new[1] - 128.0
                lab[i, 2] = l_new[2] - 128.0

    merged = [np.clip(np.round(rgb_f[i]), 0, 255).astype(np.uint8) for i in range(n) if active[i]]
    return np.array(merged, dtype=np.uint8)


def vectorize_image(img_bytes, params_json, progress_cb):
    params = json.loads(params_json)
    num_colors = int(params.get('numColors', 8))
    smoothness = float(params.get('smoothness', 2.2))
    speck_size = float(params.get('speckSize', 60))
    tol = float(params.get('tolerance', 2.6))
    corner_angle = float(params.get('cornerAngle', 35.0))

    # Step 1: Load as RGBA
    progress_cb('step', 1, 8, 'Loading image as RGBA...')
    raw_bytes = bytes(img_bytes.to_py()) if hasattr(img_bytes, 'to_py') else bytes(img_bytes)
    img = Image.open(io.BytesIO(raw_bytes)).convert('RGBA')
    W, H = img.size
    rgba = np.array(img, dtype=np.uint8)
    del img

    rgb = rgba[:, :, :3]
    alpha = rgba[:, :, 3]
    opaque_mask = alpha >= 128
    opaque_count = int(opaque_mask.sum())

    if opaque_count == 0:
        return json.dumps({
            'svg': f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"></svg>',
            'width': W,
            'height': H,
            'scale': 4,
            'layers': []
        })

    # Choose upscale factor S based on image size to respect browser memory
    orig_pixels = W * H
    if orig_pixels <= 160000:      # <= ~400x400
        S = 4
    elif orig_pixels <= 640000:    # <= ~800x800
        S = 3
    else:
        S = 2

    # Step 2: Find main colors with KMeans on a pixel sample
    progress_cb('step', 2, 8, f'Extracting {num_colors} main colors with KMeans...')
    opaque_pixels = rgb[opaque_mask]
    sample_size = min(25000, opaque_count)
    if opaque_count > sample_size:
        rng = np.random.default_rng(42)
        idx = rng.choice(opaque_count, size=sample_size, replace=False)
        sample_rgb = opaque_pixels[idx]
    else:
        sample_rgb = opaque_pixels
    del opaque_pixels

    # Cluster in CIE Lab for better perceptual & gradient separation
    sample_lab = cv2.cvtColor(sample_rgb.reshape(1, -1, 3), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)
    sample_lab[:, 0] *= (100.0 / 255.0)
    sample_lab[:, 1] -= 128.0
    sample_lab[:, 2] -= 128.0

    k = min(num_colors, len(np.unique(sample_rgb, axis=0)))
    k = max(1, k)
    kmeans = MiniBatchKMeans(n_clusters=k, random_state=42, batch_size=2048, n_init=4)
    labels_sample = kmeans.fit_predict(sample_lab)

    # Compute true mean RGB per cluster for crisp color accuracy
    centers_rgb = np.zeros((k, 3), dtype=np.uint8)
    counts = np.zeros(k, dtype=np.int64)
    for c_idx in range(k):
        m = labels_sample == c_idx
        cnt = int(m.sum())
        counts[c_idx] = cnt
        if cnt > 0:
            centers_rgb[c_idx] = np.round(sample_rgb[m].mean(axis=0)).astype(np.uint8)
    del sample_rgb, sample_lab, labels_sample, kmeans

    # Merge near-identical colors (gentle threshold when k is high to preserve gradients)
    merge_thresh = 10.0 if k <= 12 else 6.0
    palette_rgb = merge_near_identical_colors(centers_rgb, counts, merge_thresh)
    K_final = len(palette_rgb)
    del centers_rgb, counts
    gc.collect()

    # Step 3: Upscale Sx (bicubic) + Gaussian blur sigma 2.0
    progress_cb('step', 3, 8, f'Upscaling {S}x (bicubic) and smoothing...')
    W_up, H_up = W * S, H * S
    scale_ratio = S / 4.0

    rgb_up = cv2.resize(rgb, (W_up, H_up), interpolation=cv2.INTER_CUBIC)
    del rgb, rgba
    sigma_pre = max(0.5, 2.0 * scale_ratio)
    rgb_up = cv2.GaussianBlur(rgb_up, (0, 0), sigmaX=sigma_pre)

    alpha_up = cv2.resize(alpha, (W_up, H_up), interpolation=cv2.INTER_LINEAR)
    del alpha, opaque_mask
    fg_mask = alpha_up >= 128
    del alpha_up

    # Step 4: Assign each pixel to nearest palette color (one color at a time -> low memory)
    progress_cb('step', 4, 8, 'Assigning pixels to palette colors...')
    rgb_f = rgb_up.astype(np.float32)
    del rgb_up

    best_dist = np.full((H_up, W_up), np.inf, dtype=np.float32)
    best_label = np.full((H_up, W_up), 255, dtype=np.uint8)

    for i in range(K_final):
        col = palette_rgb[i].astype(np.float32)
        d = (rgb_f[:, :, 0] - col[0]) ** 2 + (rgb_f[:, :, 1] - col[1]) ** 2 + (rgb_f[:, :, 2] - col[2]) ** 2
        better = d < best_dist
        best_dist[better] = d[better]
        best_label[better] = i
        del d, better

    best_label[~fg_mask] = 255
    del best_dist, rgb_f
    gc.collect()

    # Step 5: Smooth boundaries (blur each color mask, pick strongest)
    progress_cb('step', 5, 8, 'Smoothing color boundaries...')
    sigma_b = max(0.5, smoothness * scale_ratio)
    fg_smooth = cv2.GaussianBlur(fg_mask.astype(np.float32), (0, 0), sigmaX=sigma_b) >= 0.5
    del fg_mask

    best_score = np.zeros((H_up, W_up), dtype=np.float32)
    smooth_label = np.full((H_up, W_up), 255, dtype=np.uint8)

    for i in range(K_final):
        m = (best_label == i).astype(np.float32)
        m_blur = cv2.GaussianBlur(m, (0, 0), sigmaX=sigma_b)
        better = m_blur > best_score
        best_score[better] = m_blur[better]
        smooth_label[better] = i
        del m, m_blur, better

    smooth_label[~fg_smooth] = 255
    del best_score, best_label, fg_smooth
    gc.collect()

    # Step 6: Merge regions smaller than speck_size original pixels into neighbors
    progress_cb('step', 6, 8, 'Merging small specks into neighbors...')
    min_area_up = int(round(speck_size * S * S))
    if min_area_up > 0:
        for i in range(K_final):
            mask_i = (smooth_label == i).astype(np.uint8)
            if not mask_i.any():
                continue
            num_cc, cc_map, stats, _ = cv2.connectedComponentsWithStats(mask_i, connectivity=8)
            del mask_i
            if num_cc <= 1:
                del cc_map, stats
                continue
            areas = stats[1:, cv2.CC_STAT_AREA]
            small_ids = np.where(areas < min_area_up)[0] + 1
            for cid in small_ids:
                x, y, bw, bh, _ = stats[cid]
                x0 = max(0, x - 2)
                y0 = max(0, y - 2)
                x1 = min(W_up, x + bw + 2)
                y1 = min(H_up, y + bh + 2)
                sub_cc = cc_map[y0:y1, x0:x1]
                sub_lbl = smooth_label[y0:y1, x0:x1]
                comp_mask = (sub_cc == cid)
                dil = cv2.dilate(comp_mask.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
                border = dil & (~comp_mask)
                nbr_labels = sub_lbl[border]
                nbr_labels = nbr_labels[(nbr_labels != i) & (nbr_labels != 255)]
                if len(nbr_labels) > 0:
                    vals, cnts = np.unique(nbr_labels, return_counts=True)
                    target_lbl = vals[np.argmax(cnts)]
                    sub_lbl[comp_mask] = target_lbl
                else:
                    sub_lbl[comp_mask] = 255
            del cc_map, stats
    gc.collect()

    # Step 7: Order layers largest to smallest & dilate underneath later layers
    progress_cb('step', 7, 8, 'Ordering layers and closing hairline gaps...')
    color_areas = []
    for i in range(K_final):
        area = int((smooth_label == i).sum())
        if area > 0:
            color_areas.append((i, area))
    color_areas.sort(key=lambda item: -item[1])

    # Map each pixel to its layer rank (0 = largest, len-1 = smallest, 255 = bg)
    rank_map = np.full((H_up, W_up), 255, dtype=np.uint8)
    for rank_idx, (c_idx, _) in enumerate(color_areas):
        rank_map[smooth_label == c_idx] = rank_idx
    del smooth_label

    k_dil = max(3, int(round(7 * scale_ratio)))
    if k_dil % 2 == 0:
        k_dil += 1
    ellipse_kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k_dil, k_dil))

    # Step 8: Trace each layer with fit.py
    progress_cb('step', 8, 8, 'Tracing Bezier curves for each color layer...')
    total_fg = sum(a for _, a in color_areas) or 1
    layers = []
    min_contour_orig = min(20.0, max(4.0, speck_size * 0.5))

    for rank_idx, (c_idx, area) in enumerate(color_areas):
        mask = (rank_map == rank_idx).astype(np.uint8) * 255
        if rank_idx < len(color_areas) - 1:
            later_mask = (rank_map > rank_idx) & (rank_map < 255)
            dilated = cv2.dilate(mask, ellipse_kernel)
            mask = np.where((mask > 0) | ((dilated > 0) & later_mask), 255, 0).astype(np.uint8)
            del dilated, later_mask

        d_str = path(mask, S, tol=tol, corner_angle=corner_angle, min_area_orig=min_contour_orig)
        del mask
        if not d_str:
            continue

        hex_color = rgb_to_hex(palette_rgb[c_idx])
        layer_id = f'layer-{len(layers) + 1}-{hex_color[1:]}'
        layers.append({
            'id': layer_id,
            'hex': hex_color,
            'd': d_str,
            'areaPct': round((area / total_fg) * 100.0, 1)
        })

    del rank_map
    gc.collect()

    paths_svg = '\\n  '.join(
        f'<path id="{l["id"]}" fill="{l["hex"]}" fill-rule="evenodd" d="{l["d"]}"/>'
        for l in layers
    )
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">\\n  {paths_svg}\\n</svg>'

    return json.dumps({
        'svg': svg,
        'width': W,
        'height': H,
        'scale': S,
        'layers': layers
    })
`;

async function initPyodide() {
    if (pyodide) return pyodide;
    if (initPromise) return initPromise;

    initPromise = (async () => {
        self.postMessage({ type: 'load_progress', percent: 10, message: `Loading Pyodide v${PYODIDE_VERSION} runtime...` });
        importScripts(`${PYODIDE_BASE_URL}pyodide.js`);

        const py = await loadPyodide({ indexURL: PYODIDE_BASE_URL });

        self.postMessage({ type: 'load_progress', percent: 40, message: 'Loading numpy, scipy, Pillow, OpenCV & scikit-learn...' });
        await py.loadPackage(['numpy', 'scipy', 'scikit-learn', 'opencv-python', 'pillow']);

        self.postMessage({ type: 'load_progress', percent: 90, message: 'Compiling vectorization pipeline...' });
        py.runPython(PYTHON_PIPELINE);

        pyodide = py;
        self.postMessage({ type: 'load_progress', percent: 100, message: 'Ready!' });
        self.postMessage({ type: 'ready' });
        return pyodide;
    })();

    return initPromise;
}

self.onmessage = async (event) => {
    const { type, id, imageBytes, params } = event.data;

    if (type === 'init') {
        try {
            await initPyodide();
        } catch (err) {
            initPromise = null;
            self.postMessage({ type: 'error', id, error: err?.message || 'Failed to load Pyodide runtime.' });
        }
        return;
    }

    if (type === 'vectorize') {
        try {
            const py = await initPyodide();
            const pyBytes = py.toPy(new Uint8Array(imageBytes));
            const progressCb = (kind, step, total, message) => {
                self.postMessage({ type: 'step_progress', id, step, total, message });
            };

            let vectorizeFn = py.globals.get('vectorize_image');
            if (typeof vectorizeFn !== 'function') {
                py.runPython(PYTHON_PIPELINE);
                vectorizeFn = py.globals.get('vectorize_image');
            }
            const resultJson = vectorizeFn(pyBytes, JSON.stringify(params || {}), progressCb);
            pyBytes.destroy();
            vectorizeFn.destroy();

            const result = JSON.parse(resultJson);
            self.postMessage({ type: 'result', id, result });
        } catch (err) {
            self.postMessage({ type: 'error', id, error: err?.message || 'Vectorization failed.' });
        }
    }
};
