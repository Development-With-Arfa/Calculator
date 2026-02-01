class Calculator {
    constructor(displayElement) {
        this.displayElement = displayElement;
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
        this.shouldResetScreen = false;
        this.history = [];
        this.updateDisplay();
    }

    clear() {
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
    }

    delete() {
        if (this.shouldResetScreen) {
            this.currentOperand = '0';
            this.shouldResetScreen = false;
            return;
        }

        this.currentOperand = this.currentOperand.toString().slice(0, -1);
        if (this.currentOperand === '') {
            this.currentOperand = '0';
        }
    }

    appendNumber(number) {
        if (this.shouldResetScreen) {
            this.currentOperand = '0';
            this.shouldResetScreen = false;
        }

        // Prevent multiple decimal points
        if (number === '.' && this.currentOperand.includes('.')) {
            return;
        }

        // If current operand is '0' and we're not adding a decimal, replace it
        if (this.currentOperand === '0' && number !== '.') {
            this.currentOperand = number;
        } else {
            this.currentOperand = this.currentOperand.toString() + number.toString();
        }
    }

    chooseOperation(operation) {
        if (this.currentOperand === '') return;
        if (this.previousOperand !== '') {
            this.compute();
        }
        this.operation = operation;
        this.previousOperand = this.currentOperand;
        this.shouldResetScreen = true;
    }

    compute() {
        let computation;
        const prev = parseFloat(this.previousOperand);
        const current = parseFloat(this.currentOperand);

        if (isNaN(prev) || isNaN(current)) return;

        switch (this.operation) {
            case '+':
                computation = prev + current;
                break;
            case '-':
                computation = prev - current;
                break;
            case '*':
                computation = prev * current;
                break;
            case '/':
                if (current === 0) {
                    alert("Cannot divide by zero!");
                    this.clear();
                    this.updateDisplay();
                    return;
                }
                computation = prev / current;
                break;
            case '%':
                computation = prev % current;
                break;
            default:
                return;
        }

        // Format the result to avoid floating point precision issues
        const formattedResult = this.formatResult(computation);

        // Add to history before updating the display
        const expression = `${this.formatResult(this.previousOperand)} ${this.operation} ${this.currentOperand}`;
        this.addToHistory(expression, formattedResult);

        this.currentOperand = formattedResult;
        this.operation = undefined;
        this.previousOperand = '';
        this.shouldResetScreen = true;
    }

    formatResult(value) {
        // Convert to number and back to string to handle floating point precision
        const stringValue = value.toString();

        if (stringValue.includes('e')) {
            // Handle scientific notation
            return value.toFixed(10).replace(/\.?0+$/, '');
        }

        const integerDigits = parseFloat(stringValue.split('.')[0]);
        const decimalDigits = stringValue.split('.')[1];

        let integerDisplay;
        if (isNaN(integerDigits)) {
            integerDisplay = '';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', {
                maximumFractionDigits: 0
            });
        }

        if (decimalDigits != null) {
            // Limit decimal places to avoid long decimals
            const roundedDecimal = parseFloat('0.' + decimalDigits).toFixed(10).substring(2);
            return `${integerDisplay}.${roundedDecimal.replace(/0+$/, '')}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        if (this.operation != null && this.previousOperand !== '') {
            this.displayElement.innerHTML =
                `<div style="font-size: 1.5rem; color: #bdc3c7;">${this.formatResult(this.previousOperand)} ${this.operation}</div>
                 <div>${this.currentOperand}</div>`;
        } else {
            this.displayElement.innerHTML = `<div>${this.currentOperand}</div>`;
        }
    }

    getCurrentDisplayValue() {
        if (this.operation != null && this.previousOperand !== '') {
            return `${this.formatResult(this.previousOperand)} ${this.operation} ${this.currentOperand}`;
        } else {
            return this.currentOperand;
        }
    }

    addToHistory(expression, result) {
        const historyItem = {
            expression: expression,
            result: result,
            timestamp: new Date()
        };

        this.history.push(historyItem);

        // Keep only the last 10 items to prevent the history from growing too large
        if (this.history.length > 10) {
            this.history.shift();
        }

        this.updateHistoryDisplay();
    }

    updateHistoryDisplay() {
        const historyList = document.getElementById('history-list');
        historyList.innerHTML = '';

        // Display history items in reverse order (most recent first)
        for (let i = this.history.length - 1; i >= 0; i--) {
            const item = this.history[i];
            const historyItemElement = document.createElement('div');
            historyItemElement.className = 'history-item';

            // Format the timestamp to show time only
            const timeString = item.timestamp.toLocaleTimeString();

            historyItemElement.textContent = `${timeString}: ${item.expression} = ${item.result}`;

            // Add click event to use this calculation again
            historyItemElement.addEventListener('click', () => {
                this.currentOperand = item.result;
                this.previousOperand = '';
                this.operation = undefined;
                this.shouldResetScreen = false;
                this.updateDisplay();
            });

            historyList.appendChild(historyItemElement);
        }
    }

    clearHistory() {
        this.history = [];
        this.updateHistoryDisplay();
    }
}

// Create a single audio context for the entire application
let audioContext = null;

function initAudioContext() {
    if (!audioContext) {
        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log("Web Audio API not supported:", e);
        }
    }
}

function playButtonSound() {
    // Initialize audio context on first interaction to comply with autoplay policies
    if (!audioContext) {
        initAudioContext();
    }

    try {
        if (audioContext) {
            // Create oscillator for the beep sound
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            // Configure the sound - short, pleasant beep
            oscillator.type = 'square'; // Different waveform options: sine, square, sawtooth, triangle
            oscillator.frequency.value = 800; // Frequency in Hz

            // Configure the volume envelope
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime); // Volume
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.05);

            // Start and stop the oscillator
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.05); // Stop after 50ms

        } else {
            // Fallback: try the original audio element method
            const sound = document.getElementById('button-sound');
            if (sound) {
                sound.currentTime = 0;
                sound.play().catch(e => console.log("Audio play prevented by browser:", e));
            }
        }
    } catch (e) {
        console.log("Error playing sound:", e);
    }
}

// Initialize audio context on first user interaction
document.addEventListener('click', function initOnInteraction() {
    initAudioContext();
    document.removeEventListener('click', initOnInteraction);
}, { once: true });

document.addEventListener('keydown', function initOnInteraction() {
    initAudioContext();
    document.removeEventListener('keydown', initOnInteraction);
}, { once: true });

// Initialize calculator
document.addEventListener('DOMContentLoaded', () => {
    const displayElement = document.getElementById('display');
    const calculator = new Calculator(displayElement);

    // Add event listeners to buttons
    document.querySelectorAll('.digit').forEach(button => {
        button.addEventListener('click', () => {
            playButtonSound();
            calculator.appendNumber(button.dataset.digit);
            calculator.updateDisplay();
        });
    });

    document.querySelectorAll('[data-operation]').forEach(button => {
        button.addEventListener('click', () => {
            playButtonSound();
            calculator.chooseOperation(button.dataset.operation);
            calculator.updateDisplay();
        });
    });

    document.querySelector('[data-action="calculate"]').addEventListener('click', () => {
        playButtonSound();
        calculator.compute();
        calculator.updateDisplay();
    });

    document.querySelector('[data-action="clear"]').addEventListener('click', () => {
        playButtonSound();
        calculator.clear();
        calculator.updateDisplay();
    });

    document.querySelector('[data-action="backspace"]').addEventListener('click', () => {
        playButtonSound();
        calculator.delete();
        calculator.updateDisplay();
    });

    document.querySelector('[data-action="percentage"]').addEventListener('click', () => {
        playButtonSound();
        const current = parseFloat(calculator.currentOperand);
        if (!isNaN(current)) {
            calculator.currentOperand = (current / 100).toString();
            calculator.updateDisplay();
        }
    });

    // Keyboard support
    document.addEventListener('keydown', event => {
        if (/[0-9]/.test(event.key)) {
            playButtonSound();
            calculator.appendNumber(event.key);
            calculator.updateDisplay();
        } else if (event.key === '.') {
            playButtonSound();
            calculator.appendNumber('.');
            calculator.updateDisplay();
        } else if (event.key === '+' || event.key === '-' || event.key === '*' || event.key === '/') {
            playButtonSound();
            calculator.chooseOperation(event.key);
            calculator.updateDisplay();
        } else if (event.key === '%') {
            playButtonSound();
            const current = parseFloat(calculator.currentOperand);
            if (!isNaN(current)) {
                calculator.currentOperand = (current / 100).toString();
                calculator.updateDisplay();
            }
        } else if (event.key === 'Enter' || event.key === '=') {
            playButtonSound();
            event.preventDefault();
            calculator.compute();
            calculator.updateDisplay();
        } else if (event.key === 'Escape') {
            playButtonSound();
            calculator.clear();
            calculator.updateDisplay();
        } else if (event.key === 'Backspace') {
            playButtonSound();
            calculator.delete();
            calculator.updateDisplay();
        }
    });

    // Copy to clipboard functionality
    document.getElementById('copy-btn').addEventListener('click', () => {
        const currentValue = calculator.getCurrentDisplayValue();
        navigator.clipboard.writeText(currentValue).then(() => {
            // Visual feedback
            const copyBtn = document.getElementById('copy-btn');
            copyBtn.textContent = '✅';
            setTimeout(() => {
                copyBtn.textContent = '📋';
            }, 1000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            alert('Failed to copy result to clipboard');
        });
    });

    // Also allow copying by clicking on the display
    document.getElementById('display').addEventListener('click', () => {
        const currentValue = calculator.getCurrentDisplayValue();
        navigator.clipboard.writeText(currentValue).then(() => {
            // Visual feedback
            const copyBtn = document.getElementById('copy-btn');
            copyBtn.textContent = '✅';
            setTimeout(() => {
                copyBtn.textContent = '📋';
            }, 1000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            alert('Failed to copy result to clipboard');
        });
    });

    // History functionality
    document.getElementById('clear-history-btn').addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent triggering the expand/collapse
        calculator.clearHistory();
    });

    // Toggle history panel visibility when clicking the header
    document.getElementById('history-header').addEventListener('click', () => {
        const historyPanel = document.getElementById('history-panel');
        if (historyPanel.classList.contains('expanded')) {
            historyPanel.classList.remove('expanded');
            historyPanel.classList.add('collapsed');
        } else {
            historyPanel.classList.remove('collapsed');
            historyPanel.classList.add('expanded');
        }
    });

    // Initialize as collapsed
    const historyPanel = document.getElementById('history-panel');
    historyPanel.classList.add('collapsed');
});