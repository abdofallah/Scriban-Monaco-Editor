import { language as ScribanLanguageConfig, conf as ScribanConf, theme as ScribanTheme } from './scriban-lang.js';
import { ScribanCompletionProvider } from './scriban-completion.js';
import { ScribanValidator } from './scriban-validator.js';

/**
 * Global Registry to map Monaco Model IDs to their specific Completion Provider instances.
 */
const editorRegistry = new Map();

export class ScribanEditor {
    constructor(containerId, options = {}) {
        this.container = document.getElementById(containerId);
        this.editor = null;
        this.onChange = options.onChange || (() => { });
        this.showErrorTray = options.showErrorTray !== false; // Default to true

        this.completionProvider = new ScribanCompletionProvider();
        this.validator = new ScribanValidator();

        // Performance Tracking & Event Listeners
        this.validationTimer = null;
        this.contentChangeListener = null;
        this.markerChangeListener = null;

        // UI References
        this.ui = {
            wrapper: null,
            editor: null,
            tray: null,
            trayHeader: null,
            trayList: null,
            trayBadge: null,
            trayArrow: null
        };

        this.init(options.value || "", options.variables || []);
    }

    async init(initialValue, variables) {
        if (!window.monaco) {
            console.error("Monaco loader not found.");
            return;
        }

        // --- 1. Global Language Registration ---
        if (!monaco.languages.getLanguages().some(l => l.id === 'scriban')) {
            monaco.languages.register({ id: 'scriban' });
            monaco.languages.setMonarchTokensProvider('scriban', ScribanLanguageConfig);
            monaco.languages.setLanguageConfiguration('scriban', ScribanConf);
            monaco.editor.defineTheme('dark', ScribanTheme);

            monaco.languages.registerCompletionItemProvider('scriban', {
                triggerCharacters: ['.', '{', ' ', '|'],
                provideCompletionItems: (model, position) => {
                    const provider = editorRegistry.get(model.id);
                    return provider ? provider.provideCompletionItems(model, position) : { suggestions: [] };
                }
            });
        }

        this.completionProvider.setDynamicVariables(variables);
        this.dynamicVariables = variables;

        // --- 2. DOM Setup ---
        // We clear the user's container and create a flex wrapper inside it
        // so the editor and the tray stack vertically.
        if (this.container.childNodes.length > 0) {
            this.container.innerHTML = '';
        }

        this.ui.wrapper = document.createElement('div');
        this.ui.wrapper.style.display = 'flex';
        this.ui.wrapper.style.flexDirection = 'column';
        this.ui.wrapper.style.height = '100%';
        this.ui.wrapper.style.width = '100%';
        this.container.appendChild(this.ui.wrapper);

        // Editor Container (Flex grow to fill space)
        this.ui.editor = document.createElement('div');
        this.ui.editor.style.flex = '1';
        this.ui.editor.style.overflow = 'hidden';
        this.ui.wrapper.appendChild(this.ui.editor);

        // Problems Tray (Fixed height when open, auto when collapsed)
        if (this.showErrorTray) {
            this.createErrorTray();
        }

        // --- 3. Create Editor ---
        this.editor = monaco.editor.create(this.ui.editor, {
            value: initialValue,
            language: 'scriban',
            theme: 'dark',
            minimap: { enabled: false },
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            fontSize: 13,
            fontFamily: "'JetBrains Mono', Consolas, monospace",
            wordWrap: 'on',
            automaticLayout: true, // Crucial for resizing when tray opens/closes
            padding: { top: 10, bottom: 10 },
            fixedOverflowWidgets: true
        });

        // --- 4. Register to Registry ---
        const model = this.editor.getModel();
        editorRegistry.set(model.id, this.completionProvider);

        // --- 5. Event Binding ---
        this.contentChangeListener = this.editor.onDidChangeModelContent(() => {
            if (this.validationTimer) clearTimeout(this.validationTimer);

            this.validationTimer = setTimeout(() => {
                if (!this.editor) return;
                this.validator.validate(this.editor.getModel(), this.dynamicVariables);
                this.onChange(this.editor.getValue());
            }, 300);
        });

        // Listen for Marker Changes (Errors/Warnings) to update the tray
        if (this.showErrorTray) {
            this.markerChangeListener = monaco.editor.onDidChangeMarkers(() => {
                this.updateErrorTray();
            });
        }

        // Initial Validate
        this.validator.validate(this.editor.getModel(), this.dynamicVariables);
    }

    createErrorTray() {
        // Tray Container
        this.ui.tray = document.createElement('div');
        Object.assign(this.ui.tray.style, {
            backgroundColor: '#1e1e1e',
            borderTop: '1px solid #333',
            color: '#ccc',
            fontFamily: 'Segoe UI, sans-serif',
            fontSize: '12px',
            display: 'flex',
            flexDirection: 'column',
            height: 'auto', // start collapsed-ish
            transition: 'height 0.2s ease',
            overflow: 'hidden'
        });

        // Header (Clickable to toggle)
        this.ui.trayHeader = document.createElement('div');
        Object.assign(this.ui.trayHeader.style, {
            backgroundColor: '#252526',
            padding: '4px 10px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            userSelect: 'none',
            borderBottom: '1px solid #252526' // Invisible border initially
        });

        // Toggle State
        this.isTrayOpen = false;
        this.ui.trayHeader.onclick = () => this.toggleTray();

        // Icon Arrow
        this.ui.trayArrow = document.createElement('span');
        this.ui.trayArrow.textContent = '▶'; // Right arrow (collapsed)
        this.ui.trayArrow.style.fontSize = '10px';
        this.ui.trayArrow.style.transition = 'transform 0.2s';

        // Title
        const title = document.createElement('span');
        title.textContent = 'PROBLEMS';
        title.style.fontWeight = 'bold';

        // Badge
        this.ui.trayBadge = document.createElement('span');
        this.ui.trayBadge.textContent = '0';
        Object.assign(this.ui.trayBadge.style, {
            backgroundColor: '#3a3d41', // Default grey
            color: '#fff',
            borderRadius: '10px',
            padding: '0 6px',
            fontSize: '11px',
            minWidth: '16px',
            textAlign: 'center'
        });

        this.ui.trayHeader.appendChild(this.ui.trayArrow);
        this.ui.trayHeader.appendChild(title);
        this.ui.trayHeader.appendChild(this.ui.trayBadge);

        // List Container
        this.ui.trayList = document.createElement('div');
        Object.assign(this.ui.trayList.style, {
            flex: '1',
            overflowY: 'auto',
            display: 'none' // Hidden by default
        });

        this.ui.tray.appendChild(this.ui.trayHeader);
        this.ui.tray.appendChild(this.ui.trayList);
        this.ui.wrapper.appendChild(this.ui.tray);
    }

    toggleTray() {
        this.isTrayOpen = !this.isTrayOpen;
        if (this.isTrayOpen) {
            this.ui.trayArrow.style.transform = 'rotate(90deg)'; // Down arrow
            this.ui.trayList.style.display = 'block';
            this.ui.tray.style.height = '150px'; // Expanded Height
            this.ui.trayHeader.style.borderBottom = '1px solid #333';
        } else {
            this.ui.trayArrow.style.transform = 'rotate(0deg)'; // Right arrow
            this.ui.trayList.style.display = 'none';
            this.ui.tray.style.height = 'auto'; // Collapsed (Header only)
            this.ui.trayHeader.style.borderBottom = '1px solid #252526';
        }
        // Force editor layout update because container height changed
        if (this.editor) this.editor.layout();
    }

    updateErrorTray() {
        if (!this.editor) return;
        const model = this.editor.getModel();
        const markers = monaco.editor.getModelMarkers({ resource: model.uri });

        // Update Badge
        this.ui.trayBadge.textContent = markers.length;
        if (markers.length > 0) {
            this.ui.trayBadge.style.backgroundColor = '#007acc'; // Blue for info
            const hasError = markers.some(m => m.severity === monaco.MarkerSeverity.Error);
            if (hasError) this.ui.trayBadge.style.backgroundColor = '#f48771'; // Red for error
        } else {
            this.ui.trayBadge.style.backgroundColor = '#3a3d41';
        }

        // Update List
        this.ui.trayList.innerHTML = '';

        // Sort: Errors first, then line number
        markers.sort((a, b) => {
            if (a.severity === b.severity) return a.startLineNumber - b.startLineNumber;
            return b.severity - a.severity; // Higher severity (8) first
        });

        markers.forEach(marker => {
            const item = document.createElement('div');
            Object.assign(item.style, {
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '3px 20px',
                cursor: 'pointer',
                borderBottom: '1px solid #2a2a2a',
                fontSize: '12px'
            });

            item.addEventListener('mouseenter', () => item.style.backgroundColor = '#2a2d2e');
            item.addEventListener('mouseleave', () => item.style.backgroundColor = 'transparent');

            // Icon
            const icon = document.createElement('span');
            let color = '#75beff'; // Info
            let symbol = 'ℹ';

            if (marker.severity === monaco.MarkerSeverity.Error) {
                color = '#f48771';
                symbol = 'ⓧ';
            } else if (marker.severity === monaco.MarkerSeverity.Warning) {
                color = '#cca700';
                symbol = '⚠';
            }

            icon.textContent = symbol;
            icon.style.color = color;
            icon.style.minWidth = '16px';

            // Message
            const msg = document.createElement('span');
            msg.textContent = marker.message;
            msg.style.flex = '1';
            msg.style.whiteSpace = 'nowrap';
            msg.style.overflow = 'hidden';
            msg.style.textOverflow = 'ellipsis';

            // Location
            const loc = document.createElement('span');
            loc.textContent = `${marker.startLineNumber}, ${marker.startColumn}`;
            loc.style.color = '#888';
            loc.style.minWidth = '50px';
            loc.style.textAlign = 'right';

            item.appendChild(icon);
            item.appendChild(msg);
            item.appendChild(loc);

            // Click to jump
            item.onclick = () => {
                this.editor.setPosition({ lineNumber: marker.startLineNumber, column: marker.startColumn });
                this.editor.revealLineInCenter(marker.startLineNumber);
                this.editor.focus();
            };

            this.ui.trayList.appendChild(item);
        });
    }

    updateContext(newVariables) {
        this.dynamicVariables = newVariables;
        this.completionProvider.setDynamicVariables(newVariables);

        if (this.editor) {
            this.validator.validate(this.editor.getModel(), this.dynamicVariables);
        }
    }

    dispose() {
        if (this.validationTimer) {
            clearTimeout(this.validationTimer);
            this.validationTimer = null;
        }

        if (this.contentChangeListener) {
            this.contentChangeListener.dispose();
            this.contentChangeListener = null;
        }

        if (this.markerChangeListener) {
            this.markerChangeListener.dispose();
            this.markerChangeListener = null;
        }

        if (this.editor) {
            const model = this.editor.getModel();
            if (model) {
                editorRegistry.delete(model.id);
            }
            this.editor.dispose();
            this.editor = null;
        }

        // Clean up DOM elements we created
        if (this.container && this.ui.wrapper) {
            this.container.innerHTML = '';
        }
    }
}