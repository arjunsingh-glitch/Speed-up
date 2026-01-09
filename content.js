(function() {
    if (typeof window.lastSetSpeed === 'undefined') {
        window.lastSetSpeed = 1.0;
    }

    function getActiveVideo() {
        const video = document.querySelector('video');
        return (video && video.readyState >= 1) ? video : null; 
    }

    function updateVideoSpeed(newSpeed, shouldSave = true) {
        const video = getActiveVideo();
        window.lastSetSpeed = Math.max(0.25, Math.min(newSpeed, 4.0)); 

        if (shouldSave) {
            chrome.storage.sync.set({'lastVideoSpeed': window.lastSetSpeed});
        }

        if (video) {
            window.isExtensionChangingSpeed = true; 
            video.playbackRate = window.lastSetSpeed;
            
            chrome.runtime.sendMessage({ action: "updateDisplay", speed: window.lastSetSpeed });
            
            setTimeout(() => { window.isExtensionChangingSpeed = false; }, 100);
        }
    }

    // --- NEW: Detect Manual Clicks on YouTube Menu ---
    document.addEventListener('click', function(e) {
        // This checks if you clicked an item in the YouTube settings menu
        if (e.target.closest('.ytp-menuitem') || e.target.closest('.ytp-settings-button')) {
            // Give YouTube a moment to process the click, then force a sync
            setTimeout(() => {
                const video = getActiveVideo();
                if (video && !window.isExtensionChangingSpeed) {
                    window.lastSetSpeed = video.playbackRate;
                    chrome.runtime.sendMessage({ action: "updateDisplay", speed: window.lastSetSpeed });
                    chrome.storage.sync.set({'lastVideoSpeed': window.lastSetSpeed});
                }
            }, 500);
        }
    }, true);

    // --- SMART MutationObserver ---
    if (typeof window.speedUpObserverInitialized === 'undefined') {
        const observer = new MutationObserver(function() {
            const video = getActiveVideo();
            if (video) {
                if (video.playbackRate !== window.lastSetSpeed && !window.isExtensionChangingSpeed) {
                    window.lastSetSpeed = video.playbackRate;
                    chrome.runtime.sendMessage({ action: "updateDisplay", speed: window.lastSetSpeed });
                    chrome.storage.sync.set({'lastVideoSpeed': window.lastSetSpeed});
                }
            }
        });

        observer.observe(document.body, { childList: true, subtree: true });
        window.speedUpObserverInitialized = true;
    }

    // --- Message Listener ---
    if (!window.speedUpListenerRegistered) {
        chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
            if (request.action === "setSpeed") {
                updateVideoSpeed(request.value, true); 
                sendResponse({action: "ack"}); 
            } else if (request.action === "requestSpeed") {
                const video = getActiveVideo();
                sendResponse({ action: "updateDisplay", speed: video ? video.playbackRate : window.lastSetSpeed });
            }
            return true; 
        });
        window.speedUpListenerRegistered = true;
    }
})();