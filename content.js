(() => {
    const wordsToCensor = [
        "fuck", "bitch", "damn", "hell", "crap", "ass", "shit", "piss",
        "cum", "dick", "pussy", "tits", "balls", "nipple", "vagina",
        "penis", "erection", "orgasm", "masturbation", "porn", "nude",
        "naked", "erotic", "kink", "fetish", "rape", "molestation",
        "incest", "bestiality", "frotteurism", "necrophilia", "pedophilia",
        "zoophilia", "exhibitionism", "voyeurism", "sadism", "masochism",
        "cunt", "hitler", "nigger", "faggot", "slut", 
        "whore", "bitch", "asshole", "nigga", "dick", 
        "cock", "arsehole", "bullshit", "blowjob", "brainfuck", 
        "arse", "dumbass", "queer", "faggot", "motherfucker",
        "ratfuck", "retard", "unclefuck", "slut", "bastard", "prick"
    ];

    const defaultReplacementWords = [
        "jolly", "festive", "presents", "nice",
        "naughty", "santa", "cheerful", "merry",
        "happy", "fun", "joyful", "delightful",
        "wonderful", "amazing", "awesome", "cool",
        "exciting", "brilliant", "fantastic", "super"];
    const replacements = new Map();
    let censorCharacter = '*';
    let censorRegex = null;
    let observer = null;
    const textStateByNode = new WeakMap();
    let censorType = document.getElementById('censorType') ? document.getElementById('censorType').value : 'character';
    let replacementWords = defaultReplacementWords;

    function updateReplacements() {
        replacements.clear();

        for (const word of wordsToCensor) {
            const hash = [...word].reduce((total, character) => total + character.charCodeAt(0), 0);
            replacements.set(word, replacementWords[hash % replacementWords.length]);
        }
    }
    updateReplacements();

    // Build the regular expression for censoring words.
    // This regex will match any of the words in the wordsToCensor array,
    // ensuring that only whole words are matched and that the matching is case-insensitive.
    // Also make sure that words with suffixes are properly matched.
    function buildCensorRegex() {
        const escapedWords = wordsToCensor.sort((a, b) => b.length - a.length)
            .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        censorRegex = new RegExp(
            `(?<=^|\\s)(${escapedWords.join('|')})(?:ing|ed|er|ers|s|es|ter|ery|head|hat|house|posting|munch)?(?=$|\\s|[.,!?;:'"()])`,
            'gi'
        );
    }

    function censorTextNode(textNode) {
        if (!textNode.nodeValue) {
            return;
        }

        let state = textStateByNode.get(textNode);
        if (state && textNode.nodeValue !== state.censored) {
            state.original = textNode.nodeValue;
        } else if (!state) {
            state = { original: textNode.nodeValue, censored: textNode.nodeValue };
            textStateByNode.set(textNode, state);
        }
        if (censorType === 'none') {
            return;
        }
        const censored = state.original.replace(censorRegex, match => {
            if (censorType === 'character') {
                return censorCharacter.repeat(match.length);
            }

            const lowercaseMatch = match.toLowerCase();
            const baseWord = wordsToCensor
                .filter(word => lowercaseMatch.startsWith(word))
                .sort((a, b) => b.length - a.length)[0];
            return replacements.get(baseWord) || 'nice';
        });

        if (censored !== textNode.nodeValue) {
            textNode.nodeValue = censored;
        }
        state.censored = censored;
    }

    // Function to censor the entire document starting from the root element.
    function censorDocument(root = document.body) {
        if (!root) {
            return;
        }

        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
                const parent = node.parentElement;
                if (!parent) {
                    return NodeFilter.FILTER_REJECT;
                }
                if (parent.closest('script, style, textarea, input, [contenteditable="true"]')) {
                    return NodeFilter.FILTER_REJECT;
                }
                return NodeFilter.FILTER_ACCEPT;
            }
        });

        let node;
        while ((node = walker.nextNode())) {
            censorTextNode(node);
        }
    }

    function applyCensorSettings(type, character) {
        if (!['character', 'replacement', 'none'].includes(type)) {
            return;
        }
        if (type === 'character' && (!character || character.length !== 1)) {
            return;
        }

        censorType = type;
        if (type === 'character') {
            censorCharacter = character;
        }
        buildCensorRegex();

        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (textStateByNode.has(node)) {
                node.nodeValue = textStateByNode.get(node).original;
            }
        }
        censorDocument();
    }

    chrome.storage.local.get(
        {
            censorCharacter: '*',
            censorType: 'character',
            replacementWords: defaultReplacementWords
        },
        ({ censorCharacter: savedCharacter,
            censorType: savedType,
            replacementWords: savedWords }) => {
            replacementWords = Array.isArray(savedWords)
                ? savedWords.filter(word => typeof word === 'string' && word.trim())
                : [];

            if (replacementWords.length === 0) {
                replacementWords = defaultReplacementWords;
            }
            updateReplacements();


            applyCensorSettings(savedType, savedCharacter);

            observer = new MutationObserver(mutations => {
                for (const mutation of mutations) {
                    if (mutation.type === 'characterData') {
                        censorTextNode(mutation.target);
                        continue;
                    }

                    for (const node of mutation.addedNodes) {
                        if (node.nodeType === Node.TEXT_NODE) {
                            censorTextNode(node);
                        } else if (node.nodeType === Node.ELEMENT_NODE) {
                            censorDocument(node);
                        }
                    }
                }
            });
            observer.observe(document.documentElement, {
                childList: true,
                characterData: true,
                subtree: true
            });
        }
    );

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message.action !== 'changeCensorType') {
            return;
        }

        if (!['character', 'replacement', 'none'].includes(message.censorType)) {
            sendResponse({ status: 'error', message: 'Choose a valid censor mode.' });
            return;
        }

        if (message.censorType === 'character'
            && (typeof message.character !== 'string' || message.character.length !== 1)) {
            sendResponse({ status: 'error', message: 'Use exactly one character.' });
            return;
        }

        applyCensorSettings(message.censorType, message.character);
        chrome.storage.local.set({
            censorCharacter: message.character,
            censorType: message.censorType
        });
        sendResponse({ status: 'success' });
    });

    chrome.storage.onChanged.addListener((changes) => {
        if (changes.replacementWords) {
            return;
        }
        const savedWords = changes.replacementWords.newValue;
        replacementWords = savedWords;
        updateReplacements();
        censorDocument();
        return;
    });

    buildCensorRegex();
    censorDocument();
})();
