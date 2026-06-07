console.log("Email Writer Extension - Content Script Loaded");

// Helper function to dynamically design and style our custom Gmail button
function createAIButton() {
   const button = document.createElement('div');
   // Uses standard Gmail CSS classes so our button matches the style of the native 'Send' buttons
   button.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3';
   button.style.marginRight = '8px';
   button.innerHTML = 'AI Reply';
   button.setAttribute('role','button');
   button.setAttribute('data-tooltip','Generate AI Reply');
   return button;
}

// Scrapes the text of the email you received so we can feed it to Spring Boot
function getEmailContent() {
    const selectors = [
        '.h7',
        '.a3s.aiL',
        '.gmail_quote',
        '[role="presentation"]'
    ];
    for (const selector of selectors) {
        const content = document.querySelector(selector);
        if (content) {
            return content.innerText.trim(); // Leaves early ONLY if text is actually found
        }
    }
    return ''; // REQUIRED FIX: Moved OUTSIDE the loop so all selectors get checked
}

// Locates the action toolbar at the bottom of the Gmail compose window
function findComposeToolbar() {
    const selectors = [
        '.btC',
        '.aDh',
        '[role="toolbar"]',
        '.gU.Up'
    ];
    for (const selector of selectors) {
        const toolbar = document.querySelector(selector);
        if (toolbar) {
            return toolbar; // Leaves early ONLY if the toolbar element is verified
        }
    }
    return null; // REQUIRED FIX: Moved OUTSIDE the loop so all selectors get checked
}

// Injects the custom 'AI Reply' button into the Gmail interface layout
function injectButton() {
    const existingButton = document.querySelector('.ai-reply-button');
    if (existingButton) existingButton.remove(); // Prevent duplicates

    const toolbar = findComposeToolbar();
    if (!toolbar) {
        console.log("Toolbar not found");
        return;
    }

    console.log("Toolbar found, creating AI button");
    const button = createAIButton();
    button.classList.add('ai-reply-button');

    // Attach click listener to invoke our Spring Boot server
    button.addEventListener('click', async () => {
        try {
            button.innerHTML = 'Generating...';
            button.style.pointerEvents = 'none'; // Safer disable state for custom `div` buttons

            const emailContent = getEmailContent();
            
            // Calls your running local backend architecture
            const response = await fetch('http://localhost:8080/api/email/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    emailContent: emailContent,
                    tone: "professional" // Sends hardcoded tone matching Spring Boot controller expectations
                })
            });

            if (!response.ok) {
                throw new Error('API Request Failed');
            }

            const generatedReply = await response.text();
            const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');

            if (composeBox) {
                composeBox.focus();
                
                // MODERN FIX: Directly inserts the generated text safely into Gmail's editor window
                const textNode = document.createTextNode(generatedReply);
                composeBox.appendChild(textNode);
                
                // Dispatches an input event so Gmail registers that text has been added
                composeBox.dispatchEvent(new Event('input', { bubbles: true }));
            } else {
                console.error('Compose box was not found');
            }
        } catch (error) {
            console.error(error);
            alert('Failed to generate reply. Make sure your Spring Boot server is running!');
        } finally {
            button.innerHTML = 'AI Reply';
            button.style.pointerEvents = 'auto'; // Re-enable click actions
        }
    });

    // Inserts our button at the very beginning of the Gmail toolbar row
    toolbar.insertBefore(button, toolbar.firstChild);
}

// MutationObserver watches the web page and triggers as soon as the user clicks 'Reply' or 'Compose'
const observer = new MutationObserver((mutations) => {
    for(const mutation of mutations) {
        const addedNodes = Array.from(mutation.addedNodes);
        const hasComposeElements = addedNodes.some(node =>
            node.nodeType === Node.ELEMENT_NODE && 
            (node.matches('.aDh, .btC, [role="dialog"]') || node.querySelector('.aDh, .btC, [role="dialog"]'))
        );

        if (hasComposeElements) {
            console.log("Compose Window Detected");
            // Delays slightly to let Gmail finish positioning elements before we inject
            setTimeout(injectButton, 500);
        }
    }
});

// Starts listening to the active browser tab DOM
observer.observe(document.body, {
    childList: true,
    subtree: true
});