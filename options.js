const defaults = [
    "jolly", "festive", "presents", "nice",
    "naughty", "santa", "cheerful", "merry",
    "happy", "fun", "joyful", "delightful",
    "wonderful", "amazing", "awesome", "cool",
    "exciting", "brilliant", "fantastic", "super"];
const input = document.getElementById('replacementWords');



chrome.storage.local.get({ replacementWords: defaults }, ({ replacementWords }) => {
    input.value = replacementWords.join('\n');
});

document.getElementById('save').addEventListener('click', () => {
    const replacementWords = input.value
        .split(/\r?\n/)
        .map(word => word.trim())
        .filter(Boolean);

    if (replacementWords.length === 0) {
        document.getElementById('status').textContent = 'Enter at least one replacement word.';
        return;
    }

    chrome.storage.local.set({ replacementWords }, () => {
        document.getElementById('status').textContent = 'Settings saved.';
    });
    document.getElementById('saved_popup').style.display = 'block';
    document.getElementById('close_saved').addEventListener('click', () => {
        document.getElementById('saved_popup').style.display = 'none';
    });

});
document.getElementById('restore_default').addEventListener('click', () => {
    input.value = defaults.join('\n');
    chrome.storage.local.set({ replacementWords: defaults }, () => {
        document.getElementById('status').textContent = 'Defaults restored.';
    });
    document.getElementById('restored_popup').style.display = 'block';
    document.getElementById('close_restored').addEventListener('click', () => {
        document.getElementById('restored_popup').style.display = 'none';
    });
});

document.getElementById('editReplacement').addEventListener('click', () => {
    document.getElementById('editReplacement_window').style.display = 'block';
});
document.getElementById('close_editReplacement').addEventListener('click', () => {
    document.getElementById('editReplacement_window').style.display = 'none';
});
document.querySelector('.toggle input').addEventListener('change', (e) => {
    document.body.classList.toggle('dark', e.target.checked);
    chrome.storage.local.set({ dark: e.target.checked });
    document.body.style.background = e.target.checked ? 'black' : 'white';
});
