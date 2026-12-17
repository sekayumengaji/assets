/* Sekayu Mengaji 2026 - External App JS */

function smOnReady(fn){if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',fn);}else{fn();}}

/* --- [1] Core UI, Transkrip, Audio Player & Theme --- */
function bukaTutupTranskrip(tombol){
    let areaTranskrip=tombol.nextElementSibling;
    while(areaTranskrip&&areaTranskrip.tagName==='BR'){areaTranskrip=areaTranskrip.nextElementSibling}
    const teksTombol=tombol.querySelector('.btn-text');
    const ikonPanah=tombol.querySelector('.arrow-transkrip');

    if(areaTranskrip){
        if(areaTranskrip.classList.contains('hidden')){
            areaTranskrip.classList.remove('hidden');
            teksTombol.innerText='Tutup Ringkasan';
            tombol.classList.add('is-open');
            if(ikonPanah)ikonPanah.style.transform='rotate(180deg)'
        }else{
            areaTranskrip.classList.add('hidden');
            teksTombol.innerText='Baca Ringkasan';
            tombol.classList.remove('is-open');
            if(ikonPanah)ikonPanah.style.transform='rotate(0deg)'
        }
    }
}
let currentPlayingAudio = null;
let currentPlayingBtn = null;
function probeAudio(url, timeoutMs) {
    return new Promise(function(resolve) {
        if (!url || /^\[?(?:LINK|ISI)_/i.test(url.trim())) return resolve({ alive: false, duration: 0 });
        var probe = new Audio();
        var settled = false;
        var metaGraceTimer = null;
        function finish(alive, dur) {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (metaGraceTimer) clearTimeout(metaGraceTimer);
            probe.onloadedmetadata = null;
            probe.ondurationchange = null;
            probe.onerror = null;
            probe.src = '';
            resolve({ alive: alive, duration: (isFinite(dur) && dur > 0) ? dur : 0 });
        }
        var timer = setTimeout(function() {
            finish(false, 0);
        }, timeoutMs || 15000);
        probe.preload = 'metadata';
        probe.ondurationchange = function() {
            if (isFinite(probe.duration) && probe.duration > 0) {
                finish(true, probe.duration);
            }
        };
        probe.onloadedmetadata = function() {
            if (isFinite(probe.duration) && probe.duration > 0) {
                finish(true, probe.duration);
            } else if (!metaGraceTimer) {
                metaGraceTimer = setTimeout(function() {
                    finish(true, probe.duration);
                }, 1500);
            }
        };
        probe.onerror = function() {
            finish(false, 0);
        };
        probe.src = url;
    });
}
smOnReady( function() {
    document.querySelectorAll('.custom-player').forEach(function(player) {
        var audioSrc1 = player.getAttribute('data-audio-src');
        var audioSrc2 = player.getAttribute('data-audio-src-2');
var audioSources = [audioSrc1, audioSrc2].filter(function(src) {
    var s = src ? src.trim() : '';
    return s !== '' && !/^\[?(?:LINK|ISI)_/i.test(s);
});
        if(audioSources.length === 0) return;
(function() {
    if (!document.body.classList.contains('view-post')) return;
    var article = player.closest('.kajian-item');
    var dlBtn = article && article.querySelector('.post-action-grid > .btn-audio');
    var dlSrc2 = (dlBtn && dlBtn.getAttribute('data-download-src-2')) || audioSrc2;
    function setInitialDuration(dur) {
        var tEl = player.querySelector('.custom-time');
        if (!audio && dur > 0 && tEl) {
            var m = Math.floor(dur / 60);
            var s = Math.floor(dur % 60);
            tEl.innerText = '0:00 / ' + m + ':' + (s < 10 ? '0' : '') + s;
        }
    }
    (function tryProbe(idx) {
        if (idx >= audioSources.length) return;
        probeAudio(audioSources[idx], 15000).then(function(res) {
            if (res && res.alive) {
                setInitialDuration(res.duration);
                if (idx > 0 && dlBtn && dlSrc2 && !/^\[?(?:LINK|ISI)_/i.test(dlSrc2.trim())) {
                    dlBtn.href = dlSrc2;
                    dlBtn.setAttribute('data-active-download', dlSrc2);
                    console.log('[SekayuMengaji] Silent swap → cadangan');
                } else {
                    console.log('[SekayuMengaji] Sumber audio OK');
                }
                return;
            }
            if (idx === 0 && dlBtn && dlSrc2 && !/^\[?(?:LINK|ISI)_/i.test(dlSrc2.trim())) {
                dlBtn.href = dlSrc2;
                dlBtn.setAttribute('data-active-download', dlSrc2);
                console.log('[SekayuMengaji] Silent swap → cadangan');
            } else if (idx === audioSources.length - 1) {
                console.warn('[SekayuMengaji] Semua sumber audio gagal di-probe');
            }
            tryProbe(idx + 1);
        });
    })(0);
})();
        var audio = null;
        var isPlayingIntent = false;
        var coverUrl = '';
        var coverMime = '';
        function applyMediaSession() {
            if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
            var article = player.closest('.kajian-item');
            var titleEl = article && article.querySelector('.judul-kajian');
            var speakerEl = article && article.querySelector('.badge-ustadz');
            var title = titleEl ? titleEl.textContent.replace(/\s+/g, ' ').trim() : document.title;
            var artist = speakerEl ? speakerEl.textContent.replace(/\s+/g, ' ').trim() : 'Sekayu Mengaji';
            try {
                navigator.mediaSession.metadata = new MediaMetadata({
                    title: title,
                    artist: artist,
                    album: 'Sekayu Mengaji',
                    artwork: coverUrl ? [{ src: coverUrl, type: coverMime || 'image/jpeg' }] : []
                });
                navigator.mediaSession.setActionHandler('play', function() { if (audio && audio.paused) btn.click(); });
                navigator.mediaSession.setActionHandler('pause', function() { if (audio && !audio.paused) btn.click(); });
                navigator.mediaSession.setActionHandler('seekbackward', function() { if (audio) audio.currentTime = Math.max(0, audio.currentTime - 10); });
                navigator.mediaSession.setActionHandler('seekforward', function() { if (audio) audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10); });
            } catch (e) {}
        }
        function fetchPartialAudioBlob(url, maxBytes) {
            return fetch(url, { mode: 'cors' }).then(function(res) {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                if (!res.body || !res.body.getReader) return res.blob();
                var reader = res.body.getReader();
                var chunks = [];
                var received = 0;
                var targetBytes = maxBytes || 524288;
                var headerChecked = false;
                function pump() {
                    return reader.read().then(function(result) {
                        if (result.done) return new Blob(chunks);
                        var val = result.value;
                        chunks.push(val);
                        received += val.byteLength;
                        if (!headerChecked && received >= 10) {
                            headerChecked = true;
                            var first = chunks[0];
                            if (first.byteLength >= 10 && first[0] === 0x49 && first[1] === 0x44 && first[2] === 0x33) {
                                var id3Size = ((first[6] & 0x7f) << 21) | ((first[7] & 0x7f) << 14) | ((first[8] & 0x7f) << 7) | (first[9] & 0x7f);
                                targetBytes = Math.min(id3Size + 128, 2097152);
                            }
                        }
                        if (received >= targetBytes) {
                            reader.cancel().catch(function() {});
                            return new Blob(chunks);
                        }
                        return pump();
                    });
                }
                return pump();
            });
        }
        if (document.body.classList.contains('view-post')) {
            (function extractCover(idx) {
                if (idx >= audioSources.length || typeof window.jsmediatags === 'undefined') return;
                var srcUrl = audioSources[idx];
                fetchPartialAudioBlob(srcUrl, 524288).then(function(audioBlob) {
                    window.jsmediatags.read(audioBlob, {
                        onSuccess: function(tag) {
                            var pic = tag && tag.tags && tag.tags.picture;
                            if (!pic || !pic.data || !pic.data.length) {
                                console.warn('[SekayuMengaji Cover] Tidak ada cover art di:', srcUrl);
                                extractCover(idx + 1);
                                return;
                            }
                            try {
                                var bytes = new Uint8Array(pic.data);
                                var mime = pic.format || 'image/jpeg';
                                var blob = new Blob([bytes], { type: mime });
                                var objectUrl = URL.createObjectURL(blob);
                                var thumbBox = player.querySelector('.custom-player-thumb');
                                var thumbImg = thumbBox && thumbBox.querySelector('img');
                                if (thumbBox && thumbImg) {
                                    thumbImg.onload = function() {
                                        thumbBox.classList.remove('hidden');
                                        thumbBox.setAttribute('aria-hidden', 'false');
                                        player.classList.add('has-thumb');
                                    };
                                    thumbImg.onerror = function() { URL.revokeObjectURL(objectUrl); };
                                    thumbImg.src = objectUrl;
                                }
                                coverUrl = objectUrl;
                                coverMime = mime;
                                if (currentPlayingAudio === audio && audio && !audio.paused) applyMediaSession();
                            } catch (e) {
                                console.warn('[SekayuMengaji Cover] Gagal render cover:', e);
                            }
                        },
                        onError: function(err) {
                            console.warn('[SekayuMengaji Cover] Gagal parse tag:', srcUrl, err);
                            extractCover(idx + 1);
                        }
                    });
                }).catch(function(err) {
                    console.warn('[SekayuMengaji Cover] Gagal fetch/CORS:', srcUrl, err);
                    extractCover(idx + 1);
                });
            })(0);
        }
        var btn = player.querySelector('.custom-play-btn');
        var progressContainer = player.querySelector('.custom-progress');
        var progressBar = player.querySelector('.custom-progress-bar');
        var timeDisplay = player.querySelector('.custom-time');
        var speedBtn = player.querySelector('.custom-speed-btn');

        var speeds = [1, 1.25, 1.5, 2];
        var savedSpeed = 1;
        try {
            var spRaw = parseFloat(localStorage.getItem('smAudioSpeed'));
            if (speeds.indexOf(spRaw) !== -1) savedSpeed = spRaw;
        } catch (e) {}
        var speedIdx = Math.max(0, speeds.indexOf(savedSpeed));
        if (speedBtn) speedBtn.textContent = savedSpeed + 'x';
        var resumeKey = audioSources.length ? ('sm_audio_pos_' + audioSources[0]) : '';
        var lastSaveTs = 0;
        var hasResumedOnce = false;
        var isSeeking = false;
        function getSeekRatio(clientX) {
            var rect = progressContainer.getBoundingClientRect();
            if (!rect.width) return 0;
            return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        }
        function previewSeek(ratio) {
            progressBar.style.width = (ratio * 100) + '%';
            if (audio && audio.duration) {
                timeDisplay.innerText = formatTime(ratio * audio.duration) + ' / ' + formatTime(audio.duration);
            }
        }
        if (progressContainer) {
            progressContainer.addEventListener('pointerdown', function(e) {
                if (!audio) loadSource(0);
                isSeeking = true;
                progressContainer.classList.add('is-seeking');
                try { progressContainer.setPointerCapture(e.pointerId); } catch (err) {}
                previewSeek(getSeekRatio(e.clientX));
            });
            progressContainer.addEventListener('pointermove', function(e) {
                if (!isSeeking) return;
                previewSeek(getSeekRatio(e.clientX));
            });
            function endSeek(e) {
                if (!isSeeking) return;
                isSeeking = false;
                progressContainer.classList.remove('is-seeking');
                var ratio = getSeekRatio(e.clientX);
                if (audio && audio.duration) {
                    audio.currentTime = ratio * audio.duration;
                    savePos(audio.currentTime);
                } else if (audio) {
                    audio.addEventListener('loadedmetadata', function onSeekMeta() {
                        audio.removeEventListener('loadedmetadata', onSeekMeta);
                        if (audio.duration) {
                            audio.currentTime = ratio * audio.duration;
                            savePos(audio.currentTime);
                        }
                    });
                }
            }
            progressContainer.addEventListener('pointerup', endSeek);
            progressContainer.addEventListener('pointercancel', endSeek);
        }
        function savePos(val) {
            if (!resumeKey) return;
            try {
                if (val > 5) localStorage.setItem(resumeKey, String(Math.floor(val)));
                else localStorage.removeItem(resumeKey);
            } catch (e) {}
        }
        function getSavedPos() {
            if (!resumeKey) return 0;
            try {
                var v = parseFloat(localStorage.getItem(resumeKey));
                return (!isNaN(v) && v > 5) ? v : 0;
            } catch (e) { return 0; }
        }

        var playIcon = '<svg viewBox="0 0 384 512" style="width: 16px; height: 16px; fill: white;"><path d="M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z"/></svg>';
        var pauseIcon = '<svg viewBox="0 0 320 512" style="width: 16px; height: 16px; fill: white;"><path d="M48 64C21.5 64 0 85.5 0 112V400c0 26.5 21.5 48 48 48H80c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H48zm192 0c-26.5 0-48 21.5-48 48V400c0 26.5 21.5 48 48 48h32c26.5 0 48-21.5 48-48V112c0-26.5-21.5-48-48-48H240z"/></svg>';
        function formatTime(seconds) { if (isNaN(seconds)) return '0:00'; var m = Math.floor(seconds / 60); var s = Math.floor(seconds % 60); return m + ':' + (s < 10 ? '0' : '') + s; }

        if (speedBtn) {
            speedBtn.addEventListener('click', function(e) {
                e.preventDefault();
                speedIdx = (speedIdx + 1) % speeds.length;
                var nextSpeed = speeds[speedIdx];
                speedBtn.textContent = nextSpeed + 'x';
                try { localStorage.setItem('smAudioSpeed', String(nextSpeed)); } catch (err) {}
                if (audio) audio.playbackRate = nextSpeed;
            });
        }

        window.addEventListener('beforeunload', function() {
            if (audio && audio.currentTime > 5 && (!audio.duration || audio.currentTime < audio.duration - 10)) {
                savePos(audio.currentTime);
            }
        });
        function loadSource(index) {
            if (audio) {
                audio.pause();
                audio.src = "";
            }
            audio = new Audio(audioSources[index]);
            audio.playbackRate = speeds[speedIdx];
            audio.addEventListener('error', function() {
                console.warn('Audio gagal dimuat (Sumber ' + (index + 1) + '): ' + audioSources[index]);
                if (index + 1 < audioSources.length) {
                    console.log('Mencoba beralih ke sumber audio ke-' + (index + 2) + '...');
                    loadSource(index + 1);
                    if (isPlayingIntent) {
                        audio.play().catch(e => console.log('Menunggu interaksi user:', e));
                    }
                } else {
                    console.error('Semua sumber audio gagal dimuat.');
                    timeDisplay.innerText = 'Gagal memuat';
                    btn.innerHTML = playIcon;
                    currentPlayingAudio = null;
                    currentPlayingBtn = null;
                    isPlayingIntent = false;
                }
            });
            audio.addEventListener('loadedmetadata', function() {
                audio.playbackRate = speeds[speedIdx];
                if (!hasResumedOnce) {
                    var savedPos = getSavedPos();
                    if (savedPos > 5 && audio.duration && savedPos < audio.duration - 10) {
                        audio.currentTime = savedPos;
                        progressBar.style.width = ((savedPos / audio.duration) * 100) + '%';
                        timeDisplay.innerText = formatTime(savedPos) + ' / ' + formatTime(audio.duration);
                        hasResumedOnce = true;
                    } else {
                        timeDisplay.innerText = '0:00 / ' + formatTime(audio.duration);
                    }
                } else {
                    timeDisplay.innerText = formatTime(audio.currentTime) + ' / ' + formatTime(audio.duration);
                }
                player.setAttribute('data-active-audio', audioSources[index]);
                var postArticle = player.closest('.kajian-item');
                if (postArticle) {
                    var downloadBtn = postArticle.querySelector('.btn-audio');
                    if (downloadBtn) downloadBtn.href = audioSources[index];
                }
            });
            audio.addEventListener('timeupdate', function() {
                if (!isNaN(audio.duration) && !isSeeking) {
                    var percent = (audio.currentTime / audio.duration) * 100;
                    progressBar.style.width = percent + '%';
                    timeDisplay.innerText = formatTime(audio.currentTime) + ' / ' + formatTime(audio.duration);
                    var now = Date.now();
                    if (now - lastSaveTs > 3000) {
                        lastSaveTs = now;
                        if (audio.currentTime < audio.duration - 10) savePos(audio.currentTime);
                    }
                }
            });
            audio.addEventListener('pause', function() {
                if (audio && audio.currentTime > 5 && (!audio.duration || audio.currentTime < audio.duration - 10)) {
                    savePos(audio.currentTime);
                }
            });
            audio.addEventListener('ended', function() {
                savePos(0);
                btn.innerHTML = playIcon;
                progressBar.style.width = '0%';
                timeDisplay.innerText = '0:00 / ' + formatTime(audio.duration);
                currentPlayingAudio = null;
                currentPlayingBtn = null;
                isPlayingIntent = false;
            });
            progressContainer.onclick = null;
        }
        btn.addEventListener('click', function() {
            if (!audio) {
                loadSource(0);
            }
            if (audio.paused) {
                if (currentPlayingAudio && currentPlayingAudio !== audio) {
                    currentPlayingAudio.pause();
                    if (currentPlayingBtn) currentPlayingBtn.innerHTML = playIcon;
                }
                isPlayingIntent = true;
                audio.play().catch(function(e) { console.log("Memuat audio...", e); });
                applyMediaSession();
                btn.innerHTML = pauseIcon;
                currentPlayingAudio = audio;
                currentPlayingBtn = btn;
            } else {
                audio.pause();
                btn.innerHTML = playIcon;
                currentPlayingAudio = null;
                currentPlayingBtn = null;
                isPlayingIntent = false;
            }
        });
var skipBackBtn = player.querySelector('.custom-skip-back');
var skipForwardBtn = player.querySelector('.custom-skip-forward');

if (skipBackBtn) {
    skipBackBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (audio) {
            audio.currentTime = Math.max(0, audio.currentTime - 10);
        }
    });
}

if (skipForwardBtn) {
    skipForwardBtn.addEventListener('click', function(e) {
        e.preventDefault();
        if (audio) {
            audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10);
        }
    });
}
    });
});
smOnReady( function() {
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode'); document.documentElement.classList.add('dark-mode-preload');
        const moon = document.getElementById('icon-moon'); const sun = document.getElementById('icon-sun');
        if (moon && sun) { moon.classList.add('hidden'); sun.classList.remove('hidden'); }
    }
});
function toggleTheme() {
    document.body.classList.toggle('dark-mode'); document.documentElement.classList.remove('dark-mode-preload');
    const moon = document.getElementById('icon-moon'); const sun = document.getElementById('icon-sun');
    if (document.body.classList.contains('dark-mode')) { localStorage.setItem('theme', 'dark'); moon.classList.add('hidden'); sun.classList.remove('hidden'); } else { localStorage.setItem('theme', 'light'); moon.classList.remove('hidden'); sun.classList.add('hidden'); }
}
smOnReady( function() {
    var posts = document.querySelectorAll('#daftarKajian > .kajian-item'); var regularPostCount = 0;
    for (var i = 0; i < posts.length; i++) {
        var isSayembara = posts[i].querySelector('.sayembara-elegan');
        var lblEls = posts[i].querySelectorAll('.blogger-post-label-meta .blogger-post-label');
        var isJadwal = false;
        for (var li = 0; li < lblEls.length; li++) { if ((lblEls[li].textContent || '').trim().toLowerCase() === 'jadwal') { isJadwal = true; break; } }
        if (isJadwal) { posts[i].style.display = 'none'; continue; }
        if (!isSayembara) { regularPostCount++; if (regularPostCount > 5) { posts[i].style.display = 'none'; } }
    }
});
function updateOnlineStatus() {
    var banner = document.getElementById('offline-banner');
    if (banner) {
        if (navigator.onLine) {
            banner.style.display = 'none';
        } else {
            banner.style.display = 'block';
        }
    }
}
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);
smOnReady( updateOnlineStatus);

document.addEventListener('click', function(e) {
    var btn = e.target.closest('.btn-audio');
    if (!btn) return;
    if (btn.dataset.smBypass === '1') {
        delete btn.dataset.smBypass;
        return;
    }
    if (btn.dataset.smDownloading === '1') {
        e.preventDefault();
        return;
    }
    var url = btn.getAttribute('data-active-download') || btn.getAttribute('href');
    if (!url || url === '#' || /^\[?(?:LINK|ISI)_/i.test(url.trim())) return;

    e.preventDefault();
    var article = btn.closest('.kajian-item');
    var titleEl = article && article.querySelector('.judul-kajian');
    var rawTitle = (titleEl ? titleEl.textContent : document.title).replace(/\s+/g, ' ').trim();
    var safeTitle = rawTitle.replace(/[\\/:*?"<>|]+/g, '-').replace(/^[.\s]+|[.\s]+$/g, '').slice(0, 120) || 'Kajian Sekayu Mengaji';
    var cleanUrl = url.split('?')[0].split('#')[0];
    var extMatch = cleanUrl.match(/\.(mp3|m4a|ogg|wav|aac|opus)$/i);
    var ext = extMatch ? extMatch[0].toLowerCase() : '.mp3';
    var fileName = safeTitle + ext;

    var originalHtml = btn.innerHTML;
    btn.dataset.smDownloading = '1';
    btn.textContent = 'Menyiapkan unduhan...';

    fetch(url, { mode: 'cors' }).then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        var total = parseInt(res.headers.get('content-length') || '0', 10);
        var contentType = res.headers.get('content-type') || 'audio/mpeg';
        if (!res.body || !res.body.getReader) {
            return res.blob().then(function(b) { return b; });
        }
        var reader = res.body.getReader();
        var chunks = [];
        var received = 0;
        function pump() {
            return reader.read().then(function(result) {
                if (result.done) return new Blob(chunks, { type: contentType });
                chunks.push(result.value);
                received += result.value.byteLength;
                if (total > 0) {
                    var pct = Math.min(99, Math.round((received / total) * 100));
                    btn.textContent = 'Mengunduh... ' + pct + '%';
                } else {
                    btn.textContent = 'Mengunduh... ' + (received / 1048576).toFixed(1) + ' MB';
                }
                return pump();
            });
        }
        return pump();
    }).then(function(blob) {
        var blobUrl = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function() { URL.revokeObjectURL(blobUrl); }, 60000);
        btn.innerHTML = originalHtml;
        delete btn.dataset.smDownloading;
    }).catch(function(err) {
        console.warn('[SekayuMengaji Download] Fallback ke unduhan standar:', err);
        btn.innerHTML = originalHtml;
        delete btn.dataset.smDownloading;
        var a = document.createElement('a');
        a.href = url;
        a.rel = 'noopener noreferrer';
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
    });
});

/* --- [2] SM Build & Share Utilities --- */
(function(){
  function smImgFail(img){
    if(!img.dataset.stage){img.dataset.stage='1';if(img.dataset.cadangan){img.src=img.dataset.cadangan;return;}}
    img.onerror=null;
    img.src='data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22640%22 height=%22360%22%3E%3Crect fill=%22%23e5e7eb%22 width=%22640%22 height=%22360%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 font-family=%22sans-serif%22 font-size=%2222%22 fill=%22%236b7280%22 text-anchor=%22middle%22 dominant-baseline=%22middle%22%3EPoster Kajian%3C/text%3E%3C/svg%3E';
  }
  window.smAmbil=function(t){
    var box=t.closest('.post-transkrip-box');
    if(!box)return{teks:'',judul:document.title,url:location.href.split('?')[0]};
    var k=box.querySelector('.transkrip-konten'),teks='';
    if(k){var s=k.innerText.trim().replace(/\n\s*\n/g,'\n\n');if(s.indexOf('⏳ Memuat ringkasan')===-1)teks=s;}
    return{teks:teks,judul:document.title,url:location.href.split('?')[0]};
  };
  window.salinArtikel=function(t){
    var d=smAmbil(t),isi=d.judul+"\n"+d.url+"\n\n-------------------\n\n"+d.teks;
    navigator.clipboard.writeText(isi).then(function(){
      var tx=t.querySelector('.btn-text-salin'),ik=t.querySelector('svg');
      tx.innerText='Berhasil Disalin!';
      ik.innerHTML='<path d="M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z"/>';
      t.classList.add('salin-berhasil');
      setTimeout(function(){
        tx.innerText='Salin Ringkasan + Sumber';
        ik.innerHTML='<path d="M208 0H332.1c12.7 0 24.9 5.1 33.9 14.1l67.9 67.9c9 9 14.1 21.2 14.1 33.9V336c0 26.5-21.5 48-48 48H208c-26.5 0-48-21.5-48-48V48c0-26.5 21.5-48 48-48zM48 128h80v64H64V448H256V416h64v48c0 26.5-21.5 48-48 48H48c-26.5 0-48-21.5-48-48V176c0-26.5 21.5-48 48-48z"/>';
        t.classList.remove('salin-berhasil');
      },2500);
    }).catch(function(){alert('Gagal menyalin.');});
  };
  window.bagikanWhatsApp=function(t){
    var d=smAmbil(t),isi=d.teks?(d.judul+"\n"+d.url+"\n\n-------------------\n\n"+d.teks):("Yuk simak rekaman kajian ini:\n\n"+d.judul+"\n"+d.url);
    window.open("https://api.whatsapp.com/send?text="+encodeURIComponent(isi),'_blank');
  };
  function smFormatArabic(container){
    if(!container||!document.createTreeWalker)return;
    var arRe=/([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:[\s\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF،؛؟.!:"'()«»-]*[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF])?)/g;
    var walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT,null,false);
    var nodes=[];var n;
    while((n=walker.nextNode())){
      var p=n.parentNode;
      if(!p||p.closest('.sm-arab,script,style,code,pre'))continue;
      if(arRe.test(n.nodeValue)){arRe.lastIndex=0;nodes.push(n);}
    }
    nodes.forEach(function(node){
      var val=node.nodeValue;
      var frag=document.createDocumentFragment();
      var last=0;var m;arRe.lastIndex=0;
      while((m=arRe.exec(val))!==null){
        if(m.index>last)frag.appendChild(document.createTextNode(val.slice(last,m.index)));
        var sp=document.createElement('span');
        sp.className='sm-arab';
        sp.setAttribute('dir','rtl');
        sp.setAttribute('lang','ar');
        sp.textContent=m[0];
        frag.appendChild(sp);
        last=arRe.lastIndex;
      }
      if(last<val.length)frag.appendChild(document.createTextNode(val.slice(last)));
      node.parentNode.replaceChild(frag,node);
    });
    container.querySelectorAll('p,li,blockquote').forEach(function(blk){
      var t=(blk.textContent||'').trim();
      if(!t)return;
      if(/[\u0600-\u06FF]/.test(t)&&!/[A-Za-z]/.test(t)){
        blk.classList.add('sm-arab-block');
        blk.setAttribute('dir','rtl');
        blk.setAttribute('lang','ar');
      }
    });
  }
  function smIsBloggerImg(url){
    return /(?:blogger\.googleusercontent\.com\/img\/|bp\.blogspot\.com\/|lh3\.googleusercontent\.com\/)/.test(url);
  }
  function smOptimizeImg(url){
    if(!url)return '';
    if(smIsBloggerImg(url)){
      if(/=s\d+(?:-c)?(?:-rw)?$/i.test(url))return url.replace(/=s\d+(?:-c)?(?:-rw)?$/i,'=w640-rw');
      if(/=w\d+(?:-h\d+)?(?:-c)?(?:-rw)?$/i.test(url))return url.replace(/=w\d+(?:-h\d+)?(?:-c)?(?:-rw)?$/i,'=w640-rw');
      if(/\/s\d+(?:-c)?\//.test(url))return url.replace(/\/s\d+(?:-c)?\//,'/w640-rw/');
      if(url.indexOf('=')===-1)return url+'=w640-rw';
      return url;
    }
    if(/^https?:\/\//i.test(url)&&!/\.webp(?:[?#]|$)/i.test(url)&&url.indexOf('wsrv.nl')===-1){
      return 'https://wsrv.nl/?url='+encodeURIComponent(url)+'&w=640&output=webp&q=80';
    }
    return url;
  }
  var smBuildCount=0;
  function smBuild(root){
    if(root.dataset.smBuilt)return;root.dataset.smBuilt='1';
    var isFirst=(smBuildCount===0);smBuildCount++;
    var d=root.dataset;
    function smCleanUrl(u){var s=String(u||'').trim();return (!s||/^\[?(?:LINK|ISI)_/i.test(s))?'':s;}
    var rawP1=smCleanUrl(d.poster),rawP2=smCleanUrl(d.poster2);
    if(!smIsBloggerImg(rawP1)&&smIsBloggerImg(rawP2)){var tmp=rawP1;rawP1=rawP2;rawP2=tmp;}
    var poster=smOptimizeImg(rawP1);
    var poster2=smIsBloggerImg(rawP2)?smOptimizeImg(rawP2):(rawP2||rawP1);
    var audio=smCleanUrl(d.audio),audio2=smCleanUrl(d.audio2);
    var unduh=smCleanUrl(d.unduh)||audio,unduh2=smCleanUrl(d.unduh2)||audio2;
    var gist=smCleanUrl(d.gist),gist2=smCleanUrl(d.gist2),gist3=smCleanUrl(d.gist3);
    var imgAttrs=isFirst?'fetchpriority="high" decoding="async" width="640" height="360"':'loading="lazy" decoding="async" width="640" height="360"';
          root.innerHTML =
'<div class="post-teaser-image"><img alt="Poster Kajian" '+imgAttrs+'></div>'+
'<div class="full-post-content">'+
  '<div class="post-audio-box"><p class="audio-label">Dengarkan Rekaman:</p>'+
    '<div class="custom-player" data-audio-src="'+audio+'" data-audio-src-2="'+audio2+'">'+
      '<div class="custom-player-thumb" aria-hidden="true"><svg viewBox="0 0 512 512"><path d="M499.1 6.3c8.1 6 12.9 15.6 12.9 25.7v72V368c0 44.2-43 80-96 80s-96-35.8-96-80s43-80 96-80c11.2 0 22 1.6 32 4.6V147L192 223.8V432c0 44.2-43 80-96 80s-96-35.8-96-80s43-80 96-80c11.2 0 22 1.6 32 4.6V200 128c0-14.1 9.3-26.6 22.8-30.7l320-96c9.7-2.9 20.2-1.1 28.3 5z"/></svg><img alt="Cover Audio Kajian" decoding="async" /></div>'+
      '<div class="custom-player-main">'+

      '<div class="custom-progress-row">'+
        '<div class="custom-progress"><div class="custom-progress-bar"></div></div>'+
        '<div class="custom-time">0:00 / 0:00</div>'+
        '<button type="button" class="custom-speed-btn" aria-label="Ubah kecepatan putar audio" title="Kecepatan putar">1x</button>'+
      '</div>'+

      '<div class="custom-play-controls">'+
  '<button class="custom-skip-btn custom-skip-back" aria-label="Mundur 10 detik"><svg viewBox="0 0 512 512"><path d="M459.5 440.6c9.5 7.9 22.8 9.7 34.1 4.4s18.4-16.6 18.4-29V96c0-12.4-7.4-23.7-18.4-29s-24.5-3.6-34.1 4.4L288 214.3V96c0-12.4-7.4-23.7-18.4-29s-24.5-3.6-34.1 4.4l-192 160C36.2 237.5 32 246.5 32 256s4.2 18.5 11.5 24.6l192 160c9.6 8 22.9 9.8 34.1 4.4S288 428.4 288 416V297.7L459.5 440.6z"/></svg></button>'+
  '<button class="custom-play-btn" aria-label="Putar atau jeda audio"><svg viewBox="0 0 384 512"><path d="M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z"/></svg></button>'+
  '<button class="custom-skip-btn custom-skip-forward" aria-label="Maju 10 detik"><svg viewBox="0 0 512 512"><path d="M52.5 440.6c-9.5 7.9-22.8 9.7-34.1 4.4S0 428.4 0 416V96C0 83.6 7.4 72.3 18.4 67s24.5-3.6 34.1 4.4L224 214.3V96c0-12.4 7.4-23.7 18.4-29s24.5-3.6 34.1 4.4l192 160c7.3 6.1 11.5 15.1 11.5 24.6s-4.2 18.5-11.5 24.6l-192 160c-9.6 8-22.9 9.8-34.1 4.4S224 428.4 224 416V297.7L52.5 440.6z"/></svg></button>'+
'</div>'+
      '</div>'+
    '</div></div>'+
  '<div class="post-action-grid" style="grid-template-columns:1fr">'+
        '<a href="'+unduh+'" data-download-src-1="'+unduh+'" data-download-src-2="'+unduh2+'" target="_blank" rel="noopener noreferrer" class="btn-audio">'+
        '<svg class="svg-icon" viewBox="0 0 512 512"><path d="M288 32c0-17.7-14.3-32-32-32s-32 14.3-32 32V274.7l-73.4-73.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l128 128c12.5 12.5 32.8 12.5 45.3 0l128-128c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L288 274.7V32zM64 352c-35.3 0-64 28.7-64 64v32c0 35.3 28.7 64 64 64H448c35.3 0 64-28.7 64-64V416c0-35.3-28.7-64-64-64H346.5l-45.3 45.3c-25 25-65.5 25-90.5 0L165.5 352H64zm368 56a24 24 0 1 1 0 48 24 24 0 1 1 0-48z"/></svg>Unduh Audio</a>'+
      '</div>'+
      '<div onclick="bukaTutupTranskrip(this)" class="btn-transkrip">'+
        '<div style="display:flex;align-items:center;gap:8px"><svg class="svg-icon" viewBox="0 0 384 512"><path d="M64 0C28.7 0 0 28.7 0 64V448c0 35.3 28.7 64 64 64H320c35.3 0 64-28.7 64-64V160H256c-17.7 0-32-14.3-32-32V0H64zM256 0V128H384L256 0zM112 256H272c8.8 0 16 7.2 16 16s-7.2 16-16 16H112c-8.8 0-16-7.2-16-16s7.2-16 16-16zm0 64H272c8.8 0 16 7.2 16 16s-7.2 16-16 16H112c-8.8 0-16-7.2-16-16s7.2-16 16-16zm0 64H272c8.8 0 16 7.2 16 16s-7.2 16-16 16H112c-8.8 0-16-7.2-16-16s7.2-16 16-16z"/></svg><span class="btn-text">Baca Ringkasan</span></div>'+
        '<svg class="svg-icon arrow-transkrip" viewBox="0 0 512 512"><path d="M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z"/></svg>'+
      '</div>'+
        '<div class="hidden post-transkrip-box">'+
          '<img alt="Poster Kajian" loading="lazy" class="transkrip-img" />'+
          '<div class="transkrip-konten"><p style="text-align:center;color:var(--gray-500);margin:20px 0">⏳ Memuat ringkasan...</p></div>'+
          '<div class="action-buttons-box">'+
            '<button onclick="salinArtikel(this)" class="btn-salin"><svg class="svg-icon" viewBox="0 0 448 512"><path d="M208 0H332.1c12.7 0 24.9 5.1 33.9 14.1l67.9 67.9c9 9 14.1 21.2 14.1 33.9V336c0 26.5-21.5 48-48 48H208c-26.5 0-48-21.5-48-48V48c0-26.5 21.5-48 48-48zM48 128h80v64H64V448H256V416h64v48c0 26.5-21.5 48-48 48H48c-26.5 0-48-21.5-48-48V176c0-26.5 21.5-48 48-48z"/></svg><span class="btn-text-salin">Salin Ringkasan + Sumber</span></button>'+
            '<button onclick="bagikanWhatsApp(this)" class="btn-wa"><svg class="svg-icon" viewBox="0 0 448 512"><path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></svg>Bagikan ke WhatsApp</button>'+
          '</div>'+
        '</div>'+
      '</div>';
    var im=root.querySelector('.post-teaser-image img');
    im.dataset.cadangan=poster2;im.onerror=function(){smImgFail(this);};im.src=poster;
    setTimeout(function() {
        var btnTranskrip = root.querySelector('.btn-transkrip');
        if (btnTranskrip) {
            btnTranskrip.classList.add('attention-grabber');
            setTimeout(function() {
                btnTranskrip.classList.remove('attention-grabber');
            }, 2500);
        }
    }, 800);
    var imTr=root.querySelector('.transkrip-img');
    if(imTr&&document.body.classList.contains('view-post')){imTr.dataset.cadangan=poster2;imTr.onerror=function(){smImgFail(this);};imTr.src=poster;}
    var el=root.querySelector('.transkrip-konten');
    var urls=[gist,gist2,gist3].filter(Boolean);
    if(!document.body.classList.contains('view-post'))return;
    if(!urls.length){
      el.innerHTML='<div style="text-align:center;padding:16px;color:var(--gray-500)"><p style="margin:0">Ringkasan materi belum tersedia.</p></div>';
      return;
    }
    (function load(i){
      if(i>=urls.length){
        el.innerHTML='<div style="text-align:center;padding:16px;color:var(--gray-500)"><p style="margin:0 0 12px">⚠️ Ringkasan tidak dapat dimuat.</p><a href="'+urls[0]+'" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:6px;background:var(--emerald-600);color:#fff;padding:8px 16px;border-radius:6px;font-weight:600;text-decoration:none">Buka di GitHub ↗</a></div>';
        return;
      }
      fetch(urls[i]).then(function(r){if(!r.ok)throw 0;return r.text();})
        .then(function(md){el.innerHTML=(typeof marked!=='undefined')?marked.parse(md):md;smFormatArabic(el);})
        .catch(function(){load(i+1);});
    })(0);
  }
  window.smBuildAll=function(){document.querySelectorAll('.sm-kajian').forEach(smBuild);};
  window.smBuildAll();
})();

/* --- [3] Multi-Materi & Multi-Pemateri Directory --- */
smOnReady( function() {
    const urlParams = new URLSearchParams(window.location.search);
    const query = urlParams.get('q');
    if (query === 'multi-materi' || query === 'multi-pemateri') {
        const errorBlocks = document.querySelectorAll('.kajian-item');
        errorBlocks.forEach(block => {
            if (block.textContent.includes('Rekaman tidak ditemukan')) {
                block.style.display = 'none';
            }
        });
        const mainContainer = document.querySelector('.main-container');
        let listHeader = document.querySelector('.list-header');
        if (!listHeader) {
            listHeader = document.createElement('div');
            listHeader.className = 'list-header';
            mainContainer.appendChild(listHeader);
        }
        listHeader.innerText = query === 'multi-materi' ? 'Daftar Materi (Tematik & Kitab)' : 'Daftar Pemateri (Ustadz)';
        const nextprev = document.querySelector('.pagination-container');
        if (nextprev) nextprev.style.display = 'none';
        let listWrapper = document.querySelector('.list-wrapper');
        if (!listWrapper) {
            listWrapper = document.createElement('div');
            listWrapper.className = 'list-wrapper';
            mainContainer.appendChild(listWrapper);
        }
const tombolHome = document.querySelector('.btn-home-page');
if (tombolHome) tombolHome.parentElement.style.display = 'none';
        const loadingIndicator = document.createElement('div');
        loadingIndicator.id = 'loading-indicator';
        loadingIndicator.style.cssText = 'text-align:center;padding:20px;color:var(--gray-500);';
        loadingIndicator.innerText = 'Memuat daftar label...';
        listWrapper.parentNode.insertBefore(loadingIndicator, listWrapper);
        const paginationContainer = document.createElement('div');
        paginationContainer.className = 'pagination-container';
        paginationContainer.id = 'custom-pagination';
        paginationContainer.style.display = 'none';
        listWrapper.parentNode.insertBefore(paginationContainer, listWrapper.nextSibling);
        const keywords = query === 'multi-materi' ? ['tematik', 'kitab'] : ['ustadz', 'ustadzah'];
        const itemsPerPage = 10;
        const fetchBatchSize = 150;
        let allUniqueLabels = [];
        let currentPage = 1;
        let isLoading = false;
        let allDataFetched = false;
        let nextStartIndex = 1;
        function renderLabels(labels) {
            if (labels.length === 0) return '<div style="text-align:center;padding:20px;color:var(--gray-500);">Tidak ada label yang sesuai.</div>';
            return labels.map(labelName => {
                const labelUrl = `/search/label/${encodeURIComponent(labelName)}`;
                return `
                    <a class="list-item-card" href="${labelUrl}">
                        <div style="display:flex; align-items:center; gap:12px; flex-grow:1;">
                            <div style="background: var(--emerald-50); border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; color: var(--emerald-600);">
                                <svg class="svg-icon" viewBox="0 0 512 512" style="width: 16px; height: 16px;"><path d="M0 252.1V48C0 21.5 21.5 0 48 0H252.1c12.7 0 24.9 5.1 33.9 14.1L499.9 228.1c18.7 18.7 18.7 49.1 0 67.9L331.9 464c-18.7 18.7-49.1 18.7-67.9 0L14.1 286C5.1 277 0 264.8 0 252.1zM112 80a32 32 0 1 0 0 64 32 32 0 1 0 0-64z"/></svg>
                            </div>
                            <span style="line-height:1.4; font-weight:700; font-size: 15px;">${labelName}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:4px; background:var(--emerald-50); color:var(--emerald-700); padding:8px 12px; border-radius:8px; font-size:13px; font-weight:600; flex-shrink:0; border:1px solid var(--emerald-100);">
                            Lihat
                            <svg class="svg-icon" viewBox="0 0 320 512" style="width:10px; height:10px;"><path d="M278.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-160 160c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L210.7 256 73.3 118.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l160 160z"/></svg>
                        </div>
                    </a>
                `;
            }).join('');
        }
        function createPageBtn(pageNum) {
            const btn = document.createElement('button');
            btn.className = 'btn-page';
            if (pageNum === currentPage) {
                btn.style.background = 'var(--emerald-700)';
                btn.style.color = 'white';
                btn.style.borderColor = 'var(--emerald-700)';
            }
            btn.innerText = pageNum;
            btn.onclick = () => {
                currentPage = pageNum;
                updateUI();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            };
            return btn;
        }
function updateUI() {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const pageLabels = allUniqueLabels.slice(start, end);
    loadingIndicator.style.display = 'none';
    listWrapper.innerHTML = renderLabels(pageLabels);
    renderPagination();
    const btnHome = document.querySelector('.btn-home-page');
    if (btnHome) {
        const parent = btnHome.parentElement;
        mainContainer.appendChild(parent);
        parent.style.display = 'block';
    }
}
        function renderPagination() {
            paginationContainer.innerHTML = '';
            const totalPages = Math.ceil(allUniqueLabels.length / itemsPerPage);
            if (totalPages <= 1 && allDataFetched) {
                paginationContainer.style.display = 'none';
                return;
            }
            paginationContainer.style.display = 'flex';
            if (currentPage > 1) {
                const prevBtn = document.createElement('button');
                prevBtn.className = 'btn-page';
                prevBtn.innerHTML = '<svg class="svg-icon" viewBox="0 0 320 512" style="width:12px;height:12px;margin-right:4px;"><path d="M41.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.3 256 246.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/></svg> Prev';
                prevBtn.onclick = () => {
                    currentPage--;
                    updateUI();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                };
                paginationContainer.appendChild(prevBtn);
            }
            let startPage = Math.max(1, currentPage - 2);
            let endPage = Math.min(totalPages, currentPage + 2);
            if (startPage > 1) {
                paginationContainer.appendChild(createPageBtn(1));
                if (startPage > 2) {
                    const dots = document.createElement('span');
                    dots.innerText = '...';
                    dots.style.alignSelf = 'center';
                    dots.style.color = 'var(--gray-500)';
                    paginationContainer.appendChild(dots);
                }
            }
            for (let i = startPage; i <= endPage; i++) {
                paginationContainer.appendChild(createPageBtn(i));
            }
            if (endPage < totalPages) {
                if (endPage < totalPages - 1) {
                    const dots = document.createElement('span');
                    dots.innerText = '...';
                    dots.style.alignSelf = 'center';
                    dots.style.color = 'var(--gray-500)';
                    paginationContainer.appendChild(dots);
                }
                paginationContainer.appendChild(createPageBtn(totalPages));
            }
            if (currentPage < totalPages || !allDataFetched) {
                const nextBtn = document.createElement('button');
                nextBtn.className = 'btn-page';
                nextBtn.innerHTML = 'Next <svg class="svg-icon" viewBox="0 0 320 512" style="width:12px;height:12px;margin-left:4px;"><path d="M278.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-160 160c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L210.7 256 73.3 118.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l160 160z"/></svg>';
                nextBtn.onclick = () => {
                    if (currentPage * itemsPerPage >= allUniqueLabels.length && !allDataFetched) {
                        fetchData(() => {
                            currentPage++;
                            updateUI();
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        });
                    } else {
                        currentPage++;
                        updateUI();
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                };
                paginationContainer.appendChild(nextBtn);
            }
        }
        function fetchData(callback) {
            if (isLoading || allDataFetched) {
                if (callback) callback();
                return;
            }
            isLoading = true;
            loadingIndicator.style.display = 'block';
            fetch(`/feeds/posts/default?alt=json&max-results=${fetchBatchSize}&start-index=${nextStartIndex}`)
                .then(res => res.json())
                .then(data => {
                    const currentBatch = data.feed.entry || [];
                    if (currentBatch.length < fetchBatchSize) {
                        allDataFetched = true;
                    }
                    currentBatch.forEach(entry => {
                        if (!entry.category) return;
                        entry.category.forEach(cat => {
                            const labelName = cat.term;
                            const lowerLabel = labelName.toLowerCase();
                            if (keywords.some(keyword => lowerLabel.includes(keyword))) {
                                if (!allUniqueLabels.includes(labelName)) {
                                    allUniqueLabels.push(labelName);
                                }
                            }
                        });
                    });
                    allUniqueLabels.sort((a, b) => a.localeCompare(b));
                    nextStartIndex += fetchBatchSize;
                    isLoading = false;
                    if (callback) callback();
                })
                .catch(err => {
                    console.error(err);
                    isLoading = false;
                    loadingIndicator.style.display = 'none';
                    listWrapper.innerHTML = '<div style="text-align:center;padding:20px;color:var(--red-700);">Gagal memuat data. Periksa koneksi internet Anda.</div>';
                });
        }
        fetchData(() => {
            updateUI();
        });
    }
});

/* --- [4] List Pagination (6/page) --- */
smOnReady( function() {
    var params = new URLSearchParams(window.location.search);
    var q = params.get('q');
    if (q === 'multi-materi' || q === 'multi-pemateri') return;

    var listWrapper = document.querySelector('.list-wrapper');
    if (!listWrapper) return;

    var cards = Array.prototype.slice.call(listWrapper.querySelectorAll(':scope > .list-item-card'));
    var perPage = 6;
    if (cards.length <= perPage) return;

    var totalPages = Math.ceil(cards.length / perPage);
    var currentPage = 1;

    var pager = document.createElement('div');
    pager.className = 'pagination-container';
    pager.id = 'list-pagination';
    listWrapper.parentNode.insertBefore(pager, listWrapper.nextSibling);

    function createBtn(label, pageNum, isActive) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-page' + (isActive ? ' is-active' : '');
        btn.innerHTML = label;
        btn.onclick = function() {
            currentPage = pageNum;
            renderPage();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
        return btn;
    }

    function renderPage() {
        var start = (currentPage - 1) * perPage;
        var end = start + perPage;
        cards.forEach(function(card, idx) {
            card.style.display = (idx >= start && idx < end) ? '' : 'none';
        });

        pager.innerHTML = '';
        if (currentPage > 1) {
            pager.appendChild(createBtn('<svg class="svg-icon" viewBox="0 0 320 512" style="width:12px;height:12px;"><path d="M41.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.3 256 246.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160z"/></svg> Prev', currentPage - 1, false));
        }

        var startPage = Math.max(1, currentPage - 2);
        var endPage = Math.min(totalPages, currentPage + 2);
        if (startPage > 1) {
            pager.appendChild(createBtn('1', 1, currentPage === 1));
            if (startPage > 2) {
                var dots1 = document.createElement('span');
                dots1.textContent = '...';
                dots1.style.cssText = 'align-self:center;color:var(--gray-500);';
                pager.appendChild(dots1);
            }
        }
        for (var i = startPage; i <= endPage; i++) {
            pager.appendChild(createBtn(String(i), i, i === currentPage));
        }
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                var dots2 = document.createElement('span');
                dots2.textContent = '...';
                dots2.style.cssText = 'align-self:center;color:var(--gray-500);';
                pager.appendChild(dots2);
            }
            pager.appendChild(createBtn(String(totalPages), totalPages, currentPage === totalPages));
        }

        if (currentPage < totalPages) {
            pager.appendChild(createBtn('Next <svg class="svg-icon" viewBox="0 0 320 512" style="width:12px;height:12px;"><path d="M278.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-160 160c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L210.7 256 73.3 118.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l160 160z"/></svg>', currentPage + 1, false));
        }
    }

    renderPage();
});

/* --- [5] Kajian Carousel --- */
function scrollCarousel(direction) {
    const wrapper = document.getElementById('kajianCarousel');
    if (!wrapper) return;

    const card = wrapper.querySelector('.kajian-item');
    if (!card) return;

    const cardWidth = card.offsetWidth;
    const scrollAmount = (cardWidth + 16) * direction;

    wrapper.scrollBy({
        left: scrollAmount,
        behavior: 'smooth'
    });
}

function updateCarouselButtons() {
    const wrapper = document.getElementById('kajianCarousel');
    const prevBtn = document.querySelector('.prev-btn');
    const nextBtn = document.querySelector('.next-btn');

    if (!wrapper || !prevBtn || !nextBtn) return;

    const scrollLeft = wrapper.scrollLeft;
    const scrollWidth = wrapper.scrollWidth;
    const clientWidth = wrapper.clientWidth;
    const maxScroll = scrollWidth - clientWidth;

    if (scrollLeft <= 10) {
        prevBtn.classList.add('is-hidden');
    } else {
        prevBtn.classList.remove('is-hidden');
    }

    if (scrollLeft >= maxScroll - 10 || maxScroll <= 0) {
        nextBtn.classList.add('is-hidden');
    } else {
        nextBtn.classList.remove('is-hidden');
    }

    var controls = document.querySelector('.carousel-controls');
    if (controls) {
      controls.classList.remove('mode-right-only', 'mode-left-only', 'mode-both', 'mode-none');
      var prevHidden = prevBtn.classList.contains('is-hidden');
      var nextHidden = nextBtn.classList.contains('is-hidden');
      if (prevHidden && !nextHidden) controls.classList.add('mode-right-only');
      else if (nextHidden && !prevHidden) controls.classList.add('mode-left-only');
      else if (!prevHidden && !nextHidden) controls.classList.add('mode-both');
      else controls.classList.add('mode-none');
    }
}

smOnReady( function() {
    const wrapper = document.getElementById('kajianCarousel');

    if (wrapper) {
        wrapper.addEventListener('scroll', updateCarouselButtons);

        window.addEventListener('resize', updateCarouselButtons);
    }

    updateCarouselButtons();
    setTimeout(updateCarouselButtons, 500);
});

/* --- [6] Jadwal Shalat Sekayu Widget --- */
(function(){
  var box = document.getElementById('jadwalShalatSekayu');
  if(!box){ return; }
  var path = window.location.pathname;
  var search = window.location.search;
  var href = window.location.href;
  var isHome = false;
  if(path === '/'){ isHome = true; }
  if(path === ''){ isHome = true; }
  if(document.body.className.indexOf('view-homepage') !== -1){ isHome = true; }
  var isSayembara = false;
  if(href.indexOf('Sayembara') !== -1){ isSayembara = true; }
  if(path.indexOf('Sayembara') !== -1){ isSayembara = true; }
  if(search.indexOf('Sayembara') !== -1){ isSayembara = true; }
  if(isSayembara && document.body){ document.body.classList.add('is-sayembara-page'); }
  var shouldRun = (window.innerWidth >= 769) || isHome || isSayembara;
  if(!shouldRun){ return; }

  var LAT = -2.8819;
  var LNG = 103.8344;
  var METHOD = 20;
  var FALLBACK = { Imsak:'04:20', Subuh:'04:30', Terbit:'05:42', Dzuhur:'11:52', Ashar:'15:15', Maghrib:'18:00', Isya:'19:12' };
  var MAP = { Imsak:'Imsak', Fajr:'Subuh', Sunrise:'Terbit', Dhuhr:'Dzuhur', Asr:'Ashar', Maghrib:'Maghrib', Isha:'Isya' };
  var ORDER = ['Imsak','Subuh','Terbit','Dzuhur','Ashar','Maghrib','Isya'];
  var UTAMA = ['Subuh','Dzuhur','Ashar','Maghrib','Isya'];
  var BULAN_HIJRIAH = ['', 'Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir', 'Rajab', 'Syaban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  var current = null;
  var timer = null;
  var AMP = String.fromCharCode(38);
  var hijriSudahTampil = false;

  function clean(t){
    var s = t || '';
    var p = s.indexOf('(');
    if(p !== -1){ s = s.substring(0, p); }
    return s.substring(0, 5);
  }
  function pad(n){ if(n < 10){ return '0' + n; } return '' + n; }
  function todayKey(){
    var d = new Date();
    return pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear();
  }
  function namaHari(){
    var d = new Date();
    return d.toLocaleDateString('id-ID', { weekday:'long' });
  }
  function hijriValid(teks){
    if(!teks){ return false; }
    if(teks.indexOf('Juni') !== -1){ return false; }
    if(teks.indexOf('Januari') !== -1){ return false; }
    if(teks.indexOf('Februari') !== -1){ return false; }
    if(teks.indexOf(' SM') !== -1){ return false; }
    if(teks.indexOf('Memuat') !== -1){ return false; }
    return true;
  }
  function tampilkanHijri(teks){
    if(!hijriValid(teks)){ return; }
    var hEl = document.getElementById('jadwalHijri');
    if(hEl){ hEl.textContent = teks; hijriSudahTampil = true; }
  }
  function hijriDariMabims(output){
    if(!output){ return ''; }
    if(!output.day){ return ''; }
    if(!output.month_name){ return ''; }
    if(!output.year){ return ''; }
    return namaHari() + ', ' + output.day + ' ' + output.month_name + ' ' + output.year + ' H';
  }
  function hijriDariAladhan(h){
    if(!h){ return ''; }
    if(!h.day){ return ''; }
    if(!h.year){ return ''; }
    var nomor = 0;
    if(h.month){
      if(h.month.number){ nomor = parseInt(h.month.number, 10); }
    }
    if(!nomor){ return ''; }
    if(nomor < 1){ return ''; }
    if(nomor > 12){ return ''; }
    return namaHari() + ', ' + h.day + ' ' + BULAN_HIJRIAH[nomor] + ' ' + h.year + ' H';
  }
  function muatHijriMabims(){
    var keyHijri = 'hijriSekayuV5-' + todayKey();
    try{
      var cachedHijri = localStorage.getItem(keyHijri);
      if(cachedHijri){ tampilkanHijri(cachedHijri); }
    }catch(e){}
    fetch('https://api.mabims.dev/api/v1/today').then(function(r){ return r.json(); }).then(function(json){
      if(!json){ return; }
      if(!json.output){ return; }
      var teks = hijriDariMabims(json.output);
      if(!hijriValid(teks)){ return; }
      tampilkanHijri(teks);
      try{ localStorage.setItem(keyHijri, teks); }catch(e){}
    }).catch(function(){});
  }
  function render(times, hijriText, statusText){
    current = times;
    for(var i = 0; i !== ORDER.length; i++){
      var el = document.getElementById('jadwal-' + ORDER[i]);
      if(el){ el.textContent = times[ORDER[i]]; }
    }
    if(hijriText){ tampilkanHijri(hijriText); }
    var sEl = document.getElementById('jadwalStatus');
    if(sEl){ sEl.textContent = statusText; }
    startCountdown();
  }
  function parseTime(hhmm, base){
    var parts = hhmm.split(':');
    return new Date(base.getFullYear(), base.getMonth(), base.getDate(), parseInt(parts[0], 10), parseInt(parts[1], 10), 0);
  }
  function startCountdown(){
    if(timer){ clearInterval(timer); }
    function tick(){
      if(!current){ return; }
      var now = new Date();
      var nextName = null;
      var nextDate = null;
      for(var i = 0; i !== UTAMA.length; i++){
        var d = parseTime(current[UTAMA[i]], now);
        if(d.getTime() > now.getTime()){ nextName = UTAMA[i]; nextDate = d; break; }
      }
      if(!nextDate){
        nextName = 'Subuh';
        nextDate = parseTime(current['Subuh'], now);
        nextDate.setDate(nextDate.getDate() + 1);
      }
      var diff = nextDate.getTime() - now.getTime();
      if(diff < 0){ diff = 0; }
      var h = Math.floor(diff / 3600000);
      var m = Math.floor((diff - h * 3600000) / 60000);
      var s = Math.floor((diff - h * 3600000 - m * 60000) / 1000);
      var cd = document.getElementById('jadwalCountdown');
      var lb = document.getElementById('jadwalNextLabel');
      if(cd){ cd.textContent = pad(h) + ':' + pad(m) + ':' + pad(s); }
      if(lb){ lb.textContent = 'Menuju ' + nextName; }
      var nt = document.getElementById('jadwalNextTime');
      if(nt){ nt.textContent = current[nextName]; }
      window.__smShalatState = { times: current, nextName: nextName, hijri: (document.getElementById('jadwalHijri') && document.getElementById('jadwalHijri').textContent) || '' };
      var items = document.querySelectorAll('#jadwalGrid .jadwal-item');
      for(var j = 0; j !== items.length; j++){
        var isNext = false;
        if(items[j].getAttribute('data-shalat') === nextName){ isNext = true; }
        if(isNext){ items[j].classList.add('is-next'); }
        if(!isNext){ items[j].classList.remove('is-next'); }
      }
    }
    tick();
    timer = setInterval(tick, 1000);
  }
  function useFallback(reason){
    render(FALLBACK, '', reason);
  }
  function load(){
    muatHijriMabims();
    var key = 'jadwalSekayuV5-' + todayKey();
    try{
      var cached = localStorage.getItem(key);
      if(cached){
        var c = JSON.parse(cached);
        if(c.times){ render(c.times, c.hijri, 'Jadwal hari ini - diperbarui otomatis'); }
        if(c.hijri){ tampilkanHijri(c.hijri); }
      }
    }catch(e){}
    var qs = ['latitude=' + LAT, 'longitude=' + LNG, 'method=' + METHOD, 'school=0', 'timezonestring=Asia/Jakarta'];
    var url = 'https://api.aladhan.com/v1/timings/' + todayKey() + '?' + qs.join(AMP);
    fetch(url).then(function(r){ return r.json(); }).then(function(json){
      if(!json){ throw new Error('kosong'); }
      if(!json.data){ throw new Error('kosong'); }
      if(!json.data.timings){ throw new Error('kosong'); }
      var raw = json.data.timings;
      var times = {};
      var keys = Object.keys(MAP);
      for(var k = 0; k !== keys.length; k++){ times[MAP[keys[k]]] = clean(raw[keys[k]]); }
      var hijriAladhan = hijriDariAladhan(json.data.hijri);
      if(!hijriSudahTampil){
        if(hijriAladhan){ tampilkanHijri(hijriAladhan); }
      }
      var hijriSimpan = '';
      if(hijriSudahTampil){
        var hEl2 = document.getElementById('jadwalHijri');
        if(hEl2){ hijriSimpan = hEl2.textContent; }
      }
      if(!hijriSimpan){ hijriSimpan = hijriAladhan; }
      try{ localStorage.setItem(key, JSON.stringify({ times: times, hijri: hijriSimpan })); }catch(e){}
      render(times, hijriSimpan, 'Jadwal hari ini - diperbarui otomatis');
    }).catch(function(){
      if(!current){ useFallback('Jadwal cadangan (offline)'); }
      if(current){
        var sEl = document.getElementById('jadwalStatus');
        if(sEl){ sEl.textContent = 'Menampilkan jadwal tersimpan - periksa koneksi untuk update live.'; }
      }
    });
  }
  if(document.readyState === 'loading'){ smOnReady( load); }
  if(document.readyState !== 'loading'){ load(); }
})();

/* --- [7] Artikel Terbaru Isi Ulang --- */
(function(){
  var TARGET = 5;
  var FEED_URL = '/feeds/posts/default?alt=json&max-results=20';

  function ready(fn){
    if (document.readyState === 'loading') smOnReady( fn);
    else fn();
  }

  function pathOf(href){
    try { return new URL(href, window.location.href).pathname.replace(/\/+$/, '').toLowerCase(); }
    catch (error) { return ''; }
  }

  function entryUrl(entry){
    var links = entry && entry.link ? entry.link : [];
    for (var i = 0; i < links.length; i++) {
      if (links[i].rel === 'alternate' && links[i].href) return links[i].href;
    }
    return '';
  }

  function entryTitle(entry){
    return String(entry && entry.title && entry.title.$t || '').replace(/\s+/g, ' ').trim();
  }

  function entryDate(entry){
    var value = Date.parse(entry && entry.published && entry.published.$t || '');
    return isFinite(value) ? value : 0;
  }

  function entryLabels(entry){
    var categories = entry && entry.category ? entry.category : [];
    return categories.map(function(category){ return String(category.term || '').trim().toLocaleLowerCase('id-ID'); });
  }

  function eligible(entry){
    var labels = entryLabels(entry);
    return !!(entryTitle(entry) && entryUrl(entry)) &&
      labels.indexOf('sayembara') === -1 &&
      labels.indexOf('jadwal') === -1 &&
      labels.indexOf('draf') === -1 &&
      labels.indexOf('draft') === -1;
  }

  function postHref(entry){
    var raw = entryUrl(entry), path = raw;
    try { path = new URL(raw, window.location.href).pathname; } catch (error) {}
    if (/[?&]m=1(&|$)/.test(window.location.search)) path += '?m=1';
    return path;
  }

  function posterBlock(entry){
    var html = entry && entry.content && entry.content.$t || '';
    if (html) {
      var parsed = new DOMParser().parseFromString(String(html), 'text/html');
      var kajian = parsed.querySelector('.sm-kajian');
      if (kajian) return document.importNode(kajian, true);
    }
    var block = document.createElement('div');
    block.className = 'sm-kajian';
    var thumb = entry && entry['media$thumbnail'] && entry['media$thumbnail'].url;
    if (thumb) block.setAttribute('data-poster', thumb);
    return block;
  }

  function buildCard(entry){
    var href = postHref(entry);
    var article = document.createElement('article');
    article.className = 'kajian-item';
    article.innerHTML =
      '<div class="kajian-inner"><div><h3 class="judul-kajian"><a></a></h3></div>' +
      '<div class="post-body"></div>' +
      '<a class="home-read-more">Buka Artikel ' +
      '<svg class="svg-icon" style="width:12px; height:12px;" viewBox="0 0 320 512"><path d="M310.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L242.7 256 73.4 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z"/></svg>' +
      '</a></div>';
    var title = article.querySelector('.judul-kajian a');
    title.href = href;
    title.textContent = entryTitle(entry);
    article.querySelector('.home-read-more').href = href;
    article.querySelector('.post-body').appendChild(posterBlock(entry));
    return article;
  }

  ready(function(){
    if (!document.body.classList.contains('view-homepage')) return;
    var track = document.getElementById('daftarKajian');
    if (!track) return;

    function trackCards(){
      var list = [];
      for (var node = track.firstElementChild; node; node = node.nextElementSibling) {
        if (node.classList.contains('kajian-item')) list.push(node);
      }
      return list;
    }
    function navCardEl(){
      for (var node = track.firstElementChild; node; node = node.nextElementSibling) {
        if (node.classList.contains('nav-card')) return node;
      }
      return null;
    }
    function isSayembaraCard(card){ return !!card.querySelector('.sayembara-elegan'); }
    function cardPath(card){
      var link = card.querySelector('.judul-kajian a');
      return link ? pathOf(link.getAttribute('href')) : '';
    }
    function shownRegular(){
      return trackCards().filter(function(card){
        return !isSayembaraCard(card) && window.getComputedStyle(card).display !== 'none';
      }).length;
    }

    var shown = shownRegular();
    if (shown >= TARGET) return;

    if (!window.__sekayuFeed20) {
      window.__sekayuFeed20 = fetch(FEED_URL, { credentials: 'same-origin' }).then(function(response){
        if (!response.ok) throw new Error('Feed artikel gagal dimuat');
        return response.json();
      });
    }
    window.__sekayuFeed20.then(function(data){
      var entries = data && data.feed && Array.isArray(data.feed.entry) ? data.feed.entry.slice() : [];
      entries = entries.filter(eligible).sort(function(a, b){
        return entryDate(b) - entryDate(a) || entryUrl(a).localeCompare(entryUrl(b));
      });

      var rankByPath = Object.create(null);
      entries.forEach(function(entry, index){ rankByPath[pathOf(entryUrl(entry))] = index; });

      var cardsByPath = Object.create(null);
      trackCards().forEach(function(card){
        var path = cardPath(card);
        if (path) cardsByPath[path] = card;
      });

      var changed = false;
      for (var i = 0; i < entries.length && shown < TARGET; i++) {
        var path = pathOf(entryUrl(entries[i]));
        var existing = cardsByPath[path];
        if (existing) {
          if (!isSayembaraCard(existing) && existing.style.display === 'none') {
            existing.style.display = '';
            shown++;
            changed = true;
          }
          continue;
        }
        var card = buildCard(entries[i]);
        var anchor = null;
        var current = trackCards();
        for (var c = 0; c < current.length; c++) {
          var rank = rankByPath[cardPath(current[c])];
          if (rank !== undefined && rank > i) { anchor = current[c]; break; }
        }
        track.insertBefore(card, anchor || navCardEl());
        cardsByPath[path] = card;
        shown++;
        changed = true;
      }
      if (!changed) return;
      if (typeof window.smBuildAll === 'function') window.smBuildAll();
      if (typeof window.updateCarouselButtons === 'function') window.updateCarouselButtons();
    }).catch(function(error){
      if (window.console && console.warn) console.warn('Artikel Terbaru tidak dapat dilengkapi:', error);
    });
  });
})();

/* --- [8] Header Widgets Relocate & Sayembara Modal --- */
(function(){
  var jadwalBox = document.getElementById('jadwalShalatSekayu');
  var homeSlot = document.getElementById('homeSayembaraSlot');
  var headerWidgets = document.getElementById('headerWidgets');
  var headerJadwalSlot = document.getElementById('headerJadwalSlot');
  var headerSayembaraSlot = document.getElementById('headerSayembaraSlot');
  var topGrid = document.getElementById('homeTopGrid');
  if(!jadwalBox || !headerWidgets || !headerJadwalSlot || !headerSayembaraSlot) return;
  var jadwalHomeParent = jadwalBox.parentNode;
  var jadwalHomeNext = jadwalBox.nextSibling;
  function isDesktop(){
    return window.innerWidth >= 769;
  }
  function keepOnlyLatestSayembara(container){
    if(!container) return;
    var cards = container.querySelectorAll('.sayembara-post-card');
    for(var i = 1; i < cards.length; i++){
      var wrap = cards[i].closest('.sayembara-anim-wrapper');
      var target = (wrap && wrap.parentNode === container) ? wrap : cards[i];
      if(target && target.parentNode) target.parentNode.removeChild(target);
    }
  }
  function moveSayembaraNodes(fromEl, toEl){
    if(!fromEl || !toEl) return;
    var nodes = Array.prototype.slice.call(fromEl.children);
    for(var i = 0; i < nodes.length; i++){
      var el = nodes[i];
      if(el.classList && (el.classList.contains('sayembara-anim-wrapper') || el.classList.contains('sayembara-post-card'))){
        toEl.appendChild(el);
      }
    }
  }
  function hasSayembaraCard(){
    return !!(homeSlot && homeSlot.querySelector('.sayembara-post-card')) ||
           !!(headerSayembaraSlot && headerSayembaraSlot.querySelector('.sayembara-post-card'));
  }
  function syncHasSayembara(){
    keepOnlyLatestSayembara(homeSlot);
    keepOnlyLatestSayembara(headerSayembaraSlot);
    if(hasSayembaraCard()){
      headerWidgets.classList.add('has-sayembara');
      if(topGrid) topGrid.classList.add('has-sayembara');
      if(homeSlot && homeSlot.querySelector('.sayembara-post-card')) homeSlot.classList.add('is-active');
    } else {
      headerWidgets.classList.remove('has-sayembara');
      if(topGrid) topGrid.classList.remove('has-sayembara');
      if(homeSlot) homeSlot.classList.remove('is-active');
      if(document.body.classList.contains('view-homepage')){ try{ sessionStorage.removeItem('sayembaraHeaderV5'); }catch(e){} }
    }
  }
  function relocate(){
    if(isDesktop()){
      if(jadwalBox.parentNode !== headerJadwalSlot) headerJadwalSlot.appendChild(jadwalBox);
      if(homeSlot){
        moveSayembaraNodes(homeSlot, headerSayembaraSlot);
        homeSlot.classList.remove('is-active');
      }
      document.body.classList.add('header-widgets-active');
      syncHasSayembara();
    } else {
      if(jadwalBox.parentNode !== jadwalHomeParent){
        if(jadwalHomeNext && jadwalHomeNext.parentNode === jadwalHomeParent) jadwalHomeParent.insertBefore(jadwalBox, jadwalHomeNext);
        else jadwalHomeParent.appendChild(jadwalBox);
      }
      if(homeSlot){
        moveSayembaraNodes(headerSayembaraSlot, homeSlot);
        keepOnlyLatestSayembara(homeSlot);
        if(homeSlot.querySelector('.sayembara-post-card')){
          homeSlot.classList.add('is-active');
          if(topGrid) topGrid.classList.add('has-sayembara');
        } else {
          homeSlot.classList.remove('is-active');
          if(topGrid) topGrid.classList.remove('has-sayembara');
        }
      }
      document.body.classList.remove('header-widgets-active');
      headerWidgets.classList.remove('has-sayembara');
    }
  }
  if(homeSlot && window.MutationObserver){
    var obs = new MutationObserver(function(){ if(isDesktop()) relocate(); else syncHasSayembara(); });
    obs.observe(homeSlot, { childList: true, subtree: false });
  }
  if(headerSayembaraSlot && window.MutationObserver){
    var obs2 = new MutationObserver(function(){ syncHasSayembara(); });
    obs2.observe(headerSayembaraSlot, { childList: true, subtree: false });
  }
  var resizeTimer = null;
  window.addEventListener('resize', function(){
    if(resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(relocate, 120);
  });
  var sayembaraFetching = false;
  function fetchSayembaraForHeader(){
    if(!isDesktop()) return;
    if(document.body.classList.contains('view-homepage')) return;
    if(headerSayembaraSlot && headerSayembaraSlot.querySelector('.sayembara-post-card, details.sayembara-elegan')) return;
    if(sayembaraFetching) return;
    sayembaraFetching = true;
    var AMP2 = String.fromCharCode(38);
    var cacheKey = 'sayembaraHeaderV5';
    function buildFromHtml(html){
      if(!html) return false;
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      var details = tmp.querySelector('details.sayembara-elegan') || tmp.querySelector('.sayembara-box');
      if(!details) return false;
      var wrapper = document.createElement('div');
      wrapper.className = 'sayembara-anim-wrapper is-visible';
      var inner = document.createElement('div');
      inner.className = 'sayembara-anim-inner';
      var article = document.createElement('article');
      article.className = 'kajian-item sayembara-post-card';
      var kajianInner = document.createElement('div');
      kajianInner.className = 'kajian-inner';
      kajianInner.appendChild(details);
      article.appendChild(kajianInner);
      inner.appendChild(article);
      wrapper.appendChild(inner);
      if(headerSayembaraSlot) headerSayembaraSlot.appendChild(wrapper);
      syncHasSayembara();
      document.body.classList.add('header-widgets-active');
      return true;
    }
    var usedCache = false;
    try{
      var cached = sessionStorage.getItem(cacheKey);
      if(cached){
        var c = JSON.parse(cached);
        if(c && c.html && (Date.now() - c.t < 600000)){
          usedCache = buildFromHtml(c.html);
        }
      }
    }catch(e){}
    fetch('/feeds/posts/default/-/Sayembara?alt=json' + AMP2 + 'max-results=1').then(function(r){ return r.json(); }).then(function(json){
      sayembaraFetching = false;
      var entry = (json && json.feed && json.feed.entry && json.feed.entry[0]) ? json.feed.entry[0] : null;
      var html = entry && entry.content ? entry.content.$t : '';
      if(!html){
        try{ sessionStorage.removeItem(cacheKey); }catch(e){}
        if(headerSayembaraSlot) headerSayembaraSlot.innerHTML = '';
        syncHasSayembara();
        return;
      }
      try{ sessionStorage.setItem(cacheKey, JSON.stringify({ html: html, t: Date.now() })); }catch(e){}
      if(!usedCache) buildFromHtml(html);
    }).catch(function(){ sayembaraFetching = false; });
  }
  function init(){
    if(headerWidgets.classList.contains('has-sayembara')) headerWidgets.classList.remove('has-sayembara');
    relocate();
    setTimeout(relocate, 100);
    setTimeout(relocate, 500);
    setTimeout(syncHasSayembara, 800);
    setTimeout(fetchSayembaraForHeader, 300);
    setTimeout(fetchSayembaraForHeader, 900);
  }
  try{ relocate(); }catch(e){}
  if(document.readyState === 'loading') smOnReady( init);
  else init();
  var sayembaraHistoryPushed = false;
  function closeSayembaraModal(fromPopState){
    var ov = document.getElementById('sayembaraModalOverlay');
    if(ov && ov.parentNode) ov.parentNode.removeChild(ov);
    document.body.classList.remove('sayembara-modal-open');
    document.body.style.removeProperty('--sayembara-scrollbar-width');
    if(!fromPopState && sayembaraHistoryPushed){
      sayembaraHistoryPushed = false;
      try { history.back(); } catch(e) {}
    } else if(fromPopState){
      sayembaraHistoryPushed = false;
    }
  }
  function openSayembaraModal(){
    if(document.getElementById('sayembaraModalOverlay')) { closeSayembaraModal(false); return; }
    var details = (headerSayembaraSlot && headerSayembaraSlot.querySelector('details.sayembara-elegan')) ||
                  (homeSlot && homeSlot.querySelector('details.sayembara-elegan'));
    var content = details ? details.querySelector('.sayembara-content') : null;
    if(!content) return;
    var overlay = document.createElement('div');
    overlay.id = 'sayembaraModalOverlay';
    overlay.className = 'sayembara-modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    var box = document.createElement('div');
    box.className = 'sayembara-modal-box';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sayembara-modal-close';
    closeBtn.setAttribute('aria-label', 'Tutup Sayembara');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', function(ev){ ev.stopPropagation(); closeSayembaraModal(); });
    box.appendChild(closeBtn);
    var clone = content.cloneNode(true);
    box.appendChild(clone);
    overlay.appendChild(box);
    overlay.addEventListener('click', function(ev){
      if(ev.target === overlay) closeSayembaraModal();
    });
    document.body.appendChild(overlay);
    var scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.body.style.setProperty('--sayembara-scrollbar-width', scrollbarWidth + 'px');
    document.body.classList.add('sayembara-modal-open');
    try {
      if(!sayembaraHistoryPushed){
        history.pushState({ sayembaraModal: true }, '', location.href);
        sayembaraHistoryPushed = true;
      }
    } catch(e) {}
    closeBtn.focus();
  }
  document.addEventListener('click', function(e){
    var summary = e.target && e.target.closest ? e.target.closest('summary') : null;
    if(!summary) return;
    var inHeader = headerSayembaraSlot && headerSayembaraSlot.contains(summary);
    var inHome = homeSlot && homeSlot.contains(summary);
    if(!inHeader && !inHome) return;
    e.preventDefault();
    e.stopPropagation();
    openSayembaraModal();
  }, true);
  window.addEventListener('popstate', function(){
    if(document.getElementById('sayembaraModalOverlay')) closeSayembaraModal(true);
    else sayembaraHistoryPushed = false;
  });
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape' && e.key !== 'Esc') return;
    if(document.getElementById('sayembaraModalOverlay')) closeSayembaraModal(false);
  });
})();

/* --- [9] Related Kajian --- */
(function() {
  smOnReady( function() {
    if (!document.body.classList.contains('view-post')) return;
    var section = document.getElementById('relatedKajian');
    var listEl = section ? section.querySelector('.related-kajian-list') : null;
    if (!section || !listEl) return;

    var rawLabels = [];
    document.querySelectorAll('.blogger-post-label-meta .blogger-post-label').forEach(function(el) {
      var name = (el.textContent || '').trim();
      if (name && name !== 'Sayembara' && name !== 'Jadwal' && name !== 'Pilihan' && rawLabels.indexOf(name) === -1) {
        rawLabels.push(name);
      }
    });

    var targetLabel = '';
    for (var i = 0; i < rawLabels.length; i++) {
      if (/kitab/i.test(rawLabels[i])) { targetLabel = rawLabels[i]; break; }
    }
    if (!targetLabel) {
      for (var j = 0; j < rawLabels.length; j++) {
        if (/ustadz/i.test(rawLabels[j])) { targetLabel = rawLabels[j]; break; }
      }
    }
    if (!targetLabel && rawLabels.length) targetLabel = rawLabels[0];

    var feedUrl = targetLabel
      ? '/feeds/posts/default/-/' + encodeURIComponent(targetLabel) + '?alt=json&max-results=6'
      : '/feeds/posts/default?alt=json&max-results=6';

    var currentPath = location.pathname.replace(/\/+$/, '');
    fetch(feedUrl).then(function(r) { return r.json(); }).then(function(data) {
      var entries = (data && data.feed && data.feed.entry) ? data.feed.entry : [];
      var chevron = '<svg aria-hidden="true" viewBox="0 0 320 512"><path d="M310.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L242.7 256 73.4 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z"/></svg>';
      var items = [];
      for (var k = 0; k < entries.length && items.length < 3; k++) {
        var e = entries[k];
        var cats = (e.category || []).map(function(c) { return c.term; });
        if (cats.indexOf('Sayembara') !== -1 || cats.indexOf('Jadwal') !== -1) continue;
        var alt = (e.link || []).find(function(l) { return l.rel === 'alternate'; });
        if (!alt || !alt.href) continue;
        try {
          var ep = new URL(alt.href).pathname.replace(/\/+$/, '');
          if (ep === currentPath) continue;
        } catch (err) {}
        var title = (e.title && e.title.$t) ? e.title.$t.trim() : '';
        if (!title) continue;
        items.push({ title: title, href: alt.href });
      }
      if (!items.length) return;
      listEl.innerHTML = items.map(function(it) {
        var safeTitle = it.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        var safeHref = it.href.replace(/"/g, '&quot;');
        return '<a class="related-kajian-item" href="' + safeHref + '"><span>' + safeTitle + '</span>' + chevron + '</a>';
      }).join('');
      section.classList.remove('hidden');
    }).catch(function() {});
  });
})();

/* --- [10] Jadwal Kajian Modal --- */
(function(){
  var cacheKey = 'jadwalKajianCacheV1';
  var cachedData = null;
  var modalHistoryPushed = false;

  function upgradeBloggerSize(url){
    if (!url) return '';
    if (/(?:blogger\.googleusercontent\.com\/img\/|bp\.blogspot\.com\/|lh3\.googleusercontent\.com\/)/.test(url)) {
      return url.replace(/=s\d+(?:-c)?(?:-rw)?$/i, '=s1200').replace(/=w\d+(?:-h\d+)?(?:-c)?(?:-rw)?$/i, '=s1200').replace(/\/s\d+(?:-c)?\//, '/s1200/');
    }
    return url;
  }

  function formatTgl(iso){
    try {
      var d = new Date(iso);
      return 'Diperbarui ' + d.toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' });
    } catch (e) { return ''; }
  }

  function parseEntry(entry){
    if (!entry) return null;
    var html = (entry.content && entry.content.$t) || '';
    var imgUrl = '';
    if (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var im = doc.querySelector('img');
      if (im) imgUrl = im.getAttribute('src') || im.getAttribute('data-src') || '';
      if (!imgUrl) {
        var kj = doc.querySelector('.sm-kajian');
        if (kj) imgUrl = kj.getAttribute('data-poster') || kj.getAttribute('data-poster2') || '';
      }
    }
    if (!imgUrl && entry['media$thumbnail'] && entry['media$thumbnail'].url) {
      imgUrl = entry['media$thumbnail'].url;
    }
    if (!imgUrl) return null;
    return {
      url: upgradeBloggerSize(imgUrl),
      title: (entry.title && entry.title.$t) ? entry.title.$t.trim() : 'Jadwal Kajian Sekayu Mengaji',
      date: formatTgl((entry.updated && entry.updated.$t) || (entry.published && entry.published.$t) || '')
    };
  }

  function applyCardState(data){
    var btn = document.getElementById('jadwalQuickBtn');
    var sub = document.getElementById('jadwalQuickSub');
    if (!btn || !sub) return;
    if (data && data.url) {
      btn.classList.remove('is-empty');
      sub.textContent = 'Lihat poster';
    } else {
      btn.classList.add('is-empty');
      sub.textContent = 'Belum ada jadwal';
    }
  }

  function fetchJadwal(cb){
    if (cachedData) { if (cb) cb(cachedData); return; }
    try {
      var raw = sessionStorage.getItem(cacheKey);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && (Date.now() - obj.t < 600000)) {
          cachedData = obj.d || null;
          applyCardState(cachedData);
          if (cb) cb(cachedData);
          return;
        }
      }
    } catch (e) {}

    fetch('/feeds/posts/default/-/Jadwal?alt=json&max-results=1')
      .then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function(json){
        var entry = (json && json.feed && json.feed.entry && json.feed.entry[0]) ? json.feed.entry[0] : null;
        cachedData = parseEntry(entry);
        try { sessionStorage.setItem(cacheKey, JSON.stringify({ d: cachedData, t: Date.now() })); } catch (e) {}
        applyCardState(cachedData);
        if (cb) cb(cachedData);
      })
      .catch(function(){
        if (cb) cb(null);
      });
  }

  function closeJadwalModal(fromPopState){
    var ov = document.getElementById('jadwalModalOverlay');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    document.body.classList.remove('sayembara-modal-open');
    if (!fromPopState && modalHistoryPushed) {
      modalHistoryPushed = false;
      try { history.back(); } catch (e) {}
    } else if (fromPopState) {
      modalHistoryPushed = false;
    }
  }

  function renderModal(data){
    closeJadwalModal(true);
    try {
      if (!modalHistoryPushed) {
        history.pushState({ jadwalModal: true }, '', location.href);
        modalHistoryPushed = true;
      }
    } catch (e) {}
    var ov = document.createElement('div');
    ov.id = 'jadwalModalOverlay';
    ov.className = 'jadwal-modal-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');

    var box = document.createElement('div');
    box.className = 'jadwal-modal-box';

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sayembara-modal-close';
    closeBtn.setAttribute('aria-label', 'Tutup Jadwal Kajian');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', function(e){ e.stopPropagation(); closeJadwalModal(); });
    box.appendChild(closeBtn);

    var h = document.createElement('h3');
    h.textContent = (data && data.title) ? data.title : 'Jadwal Kajian Terbaru';
    box.appendChild(h);

    var meta = document.createElement('p');
    meta.className = 'jadwal-modal-meta';
    meta.textContent = (data && data.url)
      ? ((data.date ? data.date + ' · ' : '') + 'Ketuk gambar untuk memperbesar.')
      : 'Info jadwal terbaru dibagikan lewat kanal resmi kami.';
    box.appendChild(meta);

    var bodyDiv = document.createElement('div');
    if (data && data.url) {
      var safeUrl = data.url.replace(/"/g, '&quot;');
      var safeTitle = (data.title || 'Jadwal Kajian').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      bodyDiv.innerHTML = '<a class="jadwal-modal-img-link" href="' + safeUrl + '" target="_blank" rel="noopener noreferrer"><img src="' + safeUrl + '" alt="' + safeTitle + '" loading="lazy"/></a>';
    } else {
      bodyDiv.innerHTML = '<div class="jadwal-modal-empty">Belum ada poster jadwal yang diunggah. Pantau info terbaru lewat WhatsApp Channel atau Telegram di bawah.</div>';
    }
    box.appendChild(bodyDiv);

    var acts = document.createElement('div');
    acts.className = 'jadwal-modal-actions';
    acts.innerHTML =
      '<a class="jadwal-modal-wa" href="https://whatsapp.com/channel/0029VaJBqlp4IBhHNT8DeB3b" target="_blank" rel="noopener noreferrer">WhatsApp Channel</a>' +
      '<a class="jadwal-modal-tg" href="https://t.me/sekayumengaji" target="_blank" rel="noopener noreferrer">Telegram Channel</a>';
    box.appendChild(acts);

    ov.appendChild(box);
    ov.addEventListener('click', function(e){ if (e.target === ov) closeJadwalModal(); });
    document.body.appendChild(ov);
    document.body.classList.add('sayembara-modal-open');
    closeBtn.focus();
  }

  window.openJadwalModal = function(){
    if (cachedData) { renderModal(cachedData); return; }
    fetchJadwal(function(d){ renderModal(d); });
  };

  smOnReady( function(){
    var btn = document.getElementById('jadwalQuickBtn');
    if (btn) {
      btn.addEventListener('click', function(){ window.openJadwalModal(); });
    }
    if (document.body.classList.contains('view-homepage')) {
      fetchJadwal();
    }
  });

  window.addEventListener('popstate', function(){
    if (document.getElementById('jadwalModalOverlay')) {
      closeJadwalModal(true);
    } else {
      modalHistoryPushed = false;
    }
  });

  document.addEventListener('keydown', function(e){
    if ((e.key === 'Escape' || e.key === 'Esc') && document.getElementById('jadwalModalOverlay')) {
      closeJadwalModal(false);
    }
  });
})();

/* --- [11] Jadwal Shalat Modal --- */
(function(){
  var shalatHistoryPushed = false;
  var ORDER = ['Imsak','Subuh','Terbit','Dzuhur','Ashar','Maghrib','Isya'];
  function closeShalatModal(fromPop){
    var ov = document.getElementById('shalatModalOverlay');
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    document.body.classList.remove('sayembara-modal-open');
    if (!fromPop && shalatHistoryPushed) {
      shalatHistoryPushed = false;
      try { history.back(); } catch(e){}
    } else if (fromPop) {
      shalatHistoryPushed = false;
    }
  }
  function openShalatModal(){
    var st = window.__smShalatState;
    if (!st || !st.times) return;
    if (document.getElementById('shalatModalOverlay')) return;
    var ov = document.createElement('div');
    ov.id = 'shalatModalOverlay';
    ov.className = 'shalat-modal-overlay';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Jadwal Shalat 5 Waktu Sekayu');

    var box = document.createElement('div');
    box.className = 'shalat-modal-box';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shalat-modal-close';
    btn.setAttribute('aria-label', 'Tutup');
    btn.innerHTML = '&#215;';
    btn.addEventListener('click', function(){ closeShalatModal(false); });
    box.appendChild(btn);

    var h = document.createElement('h3');
    h.className = 'shalat-modal-title';
    h.textContent = 'Jadwal Shalat Sekayu';
    box.appendChild(h);

    var sub = document.createElement('p');
    sub.className = 'shalat-modal-sub';
    sub.textContent = st.hijri && st.hijri !== 'Memuat Hijriah...' ? st.hijri : 'Waktu shalat wilayah Sekayu (WIB)';
    box.appendChild(sub);

    var list = document.createElement('div');
    list.className = 'shalat-modal-list';
    for (var i = 0; i < ORDER.length; i++) {
      var name = ORDER[i];
      if (!st.times[name]) continue;
      var row = document.createElement('div');
      var isNext = (name === st.nextName);
      row.className = 'shalat-modal-row' + (isNext ? ' is-next' : '');
      var left = document.createElement('span');
      left.textContent = name;
      if (isNext) {
        var b = document.createElement('span');
        b.className = 'shalat-modal-badge';
        b.textContent = 'Berikutnya';
        left.appendChild(b);
      }
      var right = document.createElement('strong');
      right.textContent = st.times[name];
      row.appendChild(left);
      row.appendChild(right);
      list.appendChild(row);
    }
    box.appendChild(list);

    var foot = document.createElement('p');
    foot.className = 'shalat-modal-foot';
    foot.textContent = 'Zona waktu WIB · Kota Sekayu, Musi Banyuasin';
    box.appendChild(foot);

    ov.appendChild(box);
    ov.addEventListener('click', function(e){ if (e.target === ov) closeShalatModal(false); });
    document.body.appendChild(ov);
    document.body.classList.add('sayembara-modal-open');
    try { history.pushState({ smShalatModal: true }, ''); shalatHistoryPushed = true; } catch(e){}
    btn.focus();
  }
  window.openShalatModal = openShalatModal;
  window.addEventListener('popstate', function(){
    if (document.getElementById('shalatModalOverlay')) closeShalatModal(true);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && document.getElementById('shalatModalOverlay')) closeShalatModal(false);
  });
  function bindCard(){
    var card = document.getElementById('jadwalShalatSekayu');
    if (!card || card.dataset.modalBound) return;
    card.dataset.modalBound = '1';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', 'Lihat jadwal shalat 5 waktu hari ini');
    card.addEventListener('click', openShalatModal);
    card.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openShalatModal(); }
    });
  }
  if (document.readyState === 'loading') smOnReady( bindCard);
  else bindCard();
})();