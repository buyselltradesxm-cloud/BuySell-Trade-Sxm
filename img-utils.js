/* Buy Sell Trade Sxm — client-side image compression for listing photos.
 *
 * Shared by index.html and marketplace.html so there is a single source of
 * truth (see the two files' handlePhotoUpload). Phones hand us 3–12 MB photos
 * straight from the camera; without this a listing upload is 30–90 MB, blows
 * the localStorage quota in demo mode, and makes the buyer feed crawl.
 *
 * window.ImgUtils.compressForListing(file, opts) -> Promise<{
 *   file:File, dataUrl:string, width, height, bytes, optimized:boolean,
 *   thumbFile:File|null, thumbDataUrl:string|null, thumbWidth, thumbHeight, thumbBytes
 * }>
 * window.ImgUtils.compressMany(files, opts) -> Promise<Array<same>>
 *
 * Every photo also gets a small "thumb" variant (480px short side) alongside the full
 * ~1600px one, from the same decode pass. Listing grids/cards should use the
 * thumb — it's a fraction of the size — and only load the full file on the
 * detail view. See mediaFor() in app-index.js / app-marketplace.js.
 */
(function () {
  'use strict';

  var DEFAULTS = {
    maxEdge: 1600,          // longest side, px — plenty for a full-screen detail view
    quality: 0.82,          // JPEG quality
    mime: 'image/jpeg',
    skipBelowBytes: 320 * 1024,  // don't bother re-encoding an already-small photo
    thumbMinEdge: 480,      // SHORTEST side, px: cards crop to fill (object-fit:cover), so the short side is what shows; 480 stays sharp on a 3x phone card
    thumbMaxEdge: 960,      // longest side cap, so a panorama thumb stays light
    thumbQuality: 0.7,
    thumbMime: 'image/webp',
    thumbFallbackQuality: 0.68,
    thumbFallbackMime: 'image/jpeg'
  };

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(new Error('read failed')); };
      r.readAsDataURL(blob);
    });
  }

  function closeBitmap(b) { if (b && typeof b.close === 'function') { try { b.close(); } catch (e) {} } }

  // Decode with EXIF orientation already applied where the browser supports it.
  function decode(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        return createImageBitmap(file, { imageOrientation: 'from-image' })
          .catch(function () { return decodeViaImg(file); });
      } catch (e) { /* older Safari throws on the options arg */ }
    }
    return decodeViaImg(file);
  }

  function decodeViaImg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        resolve(img);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('decode failed'));
      };
      img.src = url;
    });
  }

  function fitWithin(w, h, maxEdge) {
    if (Math.max(w, h) <= maxEdge) return { w: w, h: h };
    var s = maxEdge / Math.max(w, h);
    return { w: Math.round(w * s), h: Math.round(h * s) };
  }

  // Thumb size: short side down to minEdge (never upscaled), long side capped at maxEdge.
  function thumbSize(w, h, minEdge, maxEdge) {
    var s = Math.min(1, minEdge / Math.min(w, h), maxEdge / Math.max(w, h));
    return { w: Math.round(w * s), h: Math.round(h * s) };
  }

  function renameToJpg(name) {
    return String(name || 'photo').replace(/\.[^.]+$/, '') + '.jpg';
  }

  function drawnBlob(src, target, mime, quality) {
    var canvas = document.createElement('canvas');
    canvas.width = target.w;
    canvas.height = target.h;
    var ctx = canvas.getContext('2d');
    if (ctx.imageSmoothingQuality) ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, 0, 0, target.w, target.h);
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        blob ? resolve(blob) : reject(new Error('encode failed'));
      }, mime, quality);
    });
  }

  // A browser that cannot encode the requested type (Safari and WebP) does
  // not fail: it hands back a PNG, several times heavier than the JPEG this
  // replaced. So the result's type is checked instead of assumed.
  function thumbBlob(src, target, o) {
    return drawnBlob(src, target, o.thumbMime, o.thumbQuality).then(function (blob) {
      if (blob.type === o.thumbMime) return blob;
      return drawnBlob(src, target, o.thumbFallbackMime, o.thumbFallbackQuality);
    });
  }

  function compressForListing(file, opts) {
    var o = Object.assign({}, DEFAULTS, opts || {});
    if (!file || !/^image\//.test(file.type || '')) {
      return Promise.reject(new Error('not an image'));
    }

    return decode(file).then(function (src) {
      var sw = src.width, sh = src.height;
      var target = fitWithin(sw, sh, o.maxEdge);
      var thumbTarget = thumbSize(sw, sh, o.thumbMinEdge, o.thumbMaxEdge);
      var sameSize = target.w === sw && target.h === sh;

      var fullPromise;
      if (sameSize && file.size <= o.skipBelowBytes) {
        // Already small and no resize needed — ship it as-is.
        fullPromise = blobToDataUrl(file).then(function (dataUrl) {
          return { blob: file, dataUrl: dataUrl, width: sw, height: sh, bytes: file.size, optimized: false, keepOriginal: true };
        });
      } else {
        fullPromise = drawnBlob(src, target, o.mime, o.quality).then(function (blob) {
          // If re-encoding didn't actually help (small already-JPEG), keep original.
          var keepOriginal = sameSize && blob.size >= file.size;
          var finalBlob = keepOriginal ? file : blob;
          return blobToDataUrl(finalBlob).then(function (dataUrl) {
            return { blob: finalBlob, dataUrl: dataUrl, width: target.w, height: target.h, bytes: finalBlob.size, optimized: !keepOriginal, keepOriginal: keepOriginal };
          });
        });
      }

      // Thumb is always a fresh small render — there's no "ship as-is" case.
      var thumbPromise = thumbBlob(src, thumbTarget, o).then(function (blob) {
        return blobToDataUrl(blob).then(function (dataUrl) {
          return { blob: blob, dataUrl: dataUrl, width: thumbTarget.w, height: thumbTarget.h, bytes: blob.size };
        });
      }).catch(function (err) {
        console.warn('[img-utils] thumb encode failed, grid will fall back to the full photo:', err);
        return null;
      });

      return Promise.all([fullPromise, thumbPromise]).then(function (results) {
        closeBitmap(src);
        var full = results[0], thumb = results[1];
        var outFile = new File(
          [full.blob],
          full.keepOriginal ? (file.name || 'photo.jpg') : renameToJpg(file.name),
          { type: full.blob.type || o.mime, lastModified: Date.now() }
        );
        var out = {
          file: outFile, dataUrl: full.dataUrl,
          width: full.width, height: full.height,
          bytes: full.bytes, optimized: full.optimized,
          thumbFile: null, thumbDataUrl: null, thumbWidth: 0, thumbHeight: 0, thumbBytes: 0
        };
        if (thumb) {
          var thumbType = thumb.blob.type || o.thumbFallbackMime;
          out.thumbFile = new File([thumb.blob], thumbType === 'image/webp' ? 'thumb.webp' : 'thumb.jpg', { type: thumbType, lastModified: Date.now() });
          out.thumbDataUrl = thumb.dataUrl;
          out.thumbWidth = thumb.width;
          out.thumbHeight = thumb.height;
          out.thumbBytes = thumb.bytes;
        }
        return out;
      });
    });
  }

  function compressMany(files, opts) {
    var list = Array.prototype.slice.call(files || []);
    return list.reduce(function (chain, f) {
      return chain.then(function (acc) {
        return compressForListing(f, opts).then(
          function (res) { acc.push(res); return acc; },
          function (err) {
            console.warn('[img-utils] compress failed, using original:', err);
            // Not decodable at all (cloud-only Google Photos file, HEIC named .jpg...): the original would
            // only show as a broken image and fail to publish, so report it as unreadable (empty dataUrl).
            if (err && /decode failed|not an image/.test(err.message || '')) {
              acc.push({ file: f, dataUrl: '', unreadable: true, width: 0, height: 0, bytes: 0, optimized: false, thumbFile: null, thumbDataUrl: null, thumbWidth: 0, thumbHeight: 0, thumbBytes: 0 });
              return acc;
            }
            return blobToDataUrl(f).catch(function () { return ''; }).then(function (dataUrl) {
              acc.push({ file: f, dataUrl: dataUrl, width: 0, height: 0, bytes: f.size || 0, optimized: false, thumbFile: null, thumbDataUrl: null, thumbWidth: 0, thumbHeight: 0, thumbBytes: 0 });
              return acc;
            });
          }
        );
      });
    }, Promise.resolve([]));
  }

  window.ImgUtils = { compressForListing: compressForListing, compressMany: compressMany, DEFAULTS: DEFAULTS };
})();
