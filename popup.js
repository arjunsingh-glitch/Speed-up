const slider = document.getElementById('speed-slider');
const speedDisplay = document.getElementById('speed-display');
const normalButton = document.getElementById('setNormal');

// --- Helper function to run code on the active tab ---
// This function will first ensure content.js is running, then send the message.

function executeActionOnActiveTab(action, value) {
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        if (!tabs[0]) return; // No active tab found

        const tabId = tabs[0].id;

        // 1. EXECUTE SCRIPT: This ensures content.js is loaded and listening.
        // We run a simple check function first, and if it fails, we inject the whole script.
        chrome.scripting.executeScript({
            target: { tabId: tabId },
            files: ['content.js'] // Inject content.js if it's not present
        }, () => {
            // Check for injection errors (like being on a protected page)
            if (chrome.runtime.lastError) {
                console.error("Script injection failed:", chrome.runtime.lastError.message);
                speedDisplay.textContent = '1.00x';
                slider.value = 1.0;
                slider.disabled = true;
                alert("Extension is not active on this page. Please try on a video website (like YouTube) and ensure the video is playing.");
                return;
            }

            // 2. SEND MESSAGE: Once we know the script is injected, we send the message.
            chrome.tabs.sendMessage(tabId, {
                action: action,
                value: value
            }, function(response) {
                // Ignore "Receiving end does not exist" as we just injected it, 
                // but handle the response data (for 'requestSpeed')
                if (response && response.action === "updateDisplay") {
                    const currentSpeed = response.speed;
                    slider.value = currentSpeed;
                    speedDisplay.textContent = currentSpeed.toFixed(2) + 'x';
                    slider.disabled = false;
                }
            });
        });
    });
}

// --- Event Listeners ---

// 1. Slider change listener
slider.addEventListener('input', (event) => {
    const newSpeed = parseFloat(event.target.value);
    speedDisplay.textContent = newSpeed.toFixed(2) + 'x';
    executeActionOnActiveTab('setSpeed', newSpeed);
});

// 2. Reset button listener
normalButton.addEventListener('click', () => {
    slider.value = 1.0;
    speedDisplay.textContent = '1.00x';
    executeActionOnActiveTab('setSpeed', 1.0);
});


// 3. Listener for content.js messages (e.g., when the MutationObserver sets a new speed)
chrome.runtime.onMessage.addListener(
    function(request, sender, sendResponse) {
        if (request.action === "updateDisplay") {
            const currentSpeed = request.speed;
            slider.value = currentSpeed;
            speedDisplay.textContent = currentSpeed.toFixed(2) + 'x';
            slider.disabled = false;
        }
    }
);

// 4. Initial call: Get the current video speed when the popup opens.
window.onload = function() {
    executeActionOnActiveTab('requestSpeed', null);
};