// Popup script for changing the character or replacement censor mode.
document.addEventListener('DOMContentLoaded', () => {
    const characterInput = document.getElementById('character');
    const censorTypeSelect = document.getElementById('censorType');
    const changeButton = document.getElementById('change');
    const status = document.getElementById('status');
    const settingsButton = document.getElementById('settings');

    chrome.storage.local.get(
        { censorCharacter: '*', censorType: 'character' },
        ({ censorCharacter, censorType }) => {
        characterInput.value = censorCharacter;
        censorTypeSelect.value = censorType;
        characterInput.disabled = censorType === 'replacement' || censorType === 'none';
        }
    );

    censorTypeSelect.addEventListener('change', () => {
        characterInput.disabled = censorTypeSelect.value === 'replacement' || censorTypeSelect.value === 'none';
        status.textContent = '';
    });

    changeButton.addEventListener('click', () => {
        const character = characterInput.value;
        const censorType = censorTypeSelect.value;
        if (censorType === 'character' && character.length !== 1) {
            status.textContent = 'Enter exactly one character.';
            return;
        }

        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!tabs[0]) {
                status.textContent = 'No active tab found.';
                return;
            }

            chrome.tabs.sendMessage(
                tabs[0].id,
                { action: 'changeCensorType', censorType, character },
                response => {
                    if (chrome.runtime.lastError) {
                        status.textContent = 'This page cannot be changed.';
                        return;
                    }
                    status.textContent = response?.status === 'success'
                        ? 'Censor settings updated.'
                        : response?.message || 'Update failed.';
                }
            );
        });
    });

    settingsButton.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
    });

    characterInput.addEventListener('keydown', e => {
        if (e.key === 'Enter') changeButton.click();
    });
});