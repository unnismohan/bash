document.addEventListener('DOMContentLoaded', () => {
    
    // 0. Visitor Tracking (Silent)
    function trackVisitor() {
        const hasTracked = sessionStorage.getItem('portfolio_hit_recorded');
        if (hasTracked) return;

        const trackingUrl = "https://docs.google.com/forms/u/0/d/e/1FAIpQLSd56LYDmWKkMZ2N4EQZV4gSBuf0y01Bj00OmGLGnnH9n53A1Q/formResponse";
        const entryId = "entry.237474458";

        const timestamp = new Date().toISOString();
        const userAgent = navigator.userAgent;
        const screenRes = `${window.screen.width}x${window.screen.height}`;
        const info = `Hit: ${timestamp} | Res: ${screenRes} | UA: ${userAgent}`;

        const formData = new FormData();
        formData.append(entryId, info);

        fetch(trackingUrl, {
            method: 'POST',
            mode: 'no-cors',
            body: formData
        }).then(() => {
            sessionStorage.setItem('portfolio_hit_recorded', 'true');
        }).catch(() => {
            // Silently fail if blocked or offline
        });
    }
    trackVisitor();

    // 1. Live Clock for Tmux Status Bar
    const clockElement = document.getElementById('clock');
    
    function updateClock() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-US', { hour12: false });
        clockElement.textContent = timeString;
    }
    
    setInterval(updateClock, 1000);
    updateClock();

    // 2. Sequential Command "Execution" Effect
    // This makes the page load look like a script is executing commands block by block
    
    const cmdBlocks = document.querySelectorAll('.cmd-block:not(.live-input)');
    let currentBlock = 0;

    // Hide all outputs initially
    cmdBlocks.forEach(block => {
        const output = block.querySelector('.output');
        if(output) output.style.display = 'none';
        
        // Hide the typed command text initially
        const cmdTyped = block.querySelector('.cmd-typed');
        if(cmdTyped) {
            cmdTyped.dataset.text = cmdTyped.textContent;
            cmdTyped.textContent = '';
        }
    });

    function typeCommand(element, text, i, cb) {
        if (i < text.length) {
            element.textContent += text.charAt(i);
            setTimeout(() => typeCommand(element, text, i + 1, cb), Math.random() * 50 + 20); // typing speed
        } else {
            setTimeout(cb, 200); // slight pause before showing output
        }
    }

    function executeNextBlock() {
        if (currentBlock < cmdBlocks.length) {
            const block = cmdBlocks[currentBlock];
            const cmdTyped = block.querySelector('.cmd-typed');
            const output = block.querySelector('.output');

            if (cmdTyped && output) {
                // Type the command out
                typeCommand(cmdTyped, cmdTyped.dataset.text, 0, () => {
                    // Show the output instantaneously after typing finishes
                    output.style.display = 'block';
                    window.scrollTo(0, document.body.scrollHeight); // Auto scroll down
                    
                    currentBlock++;
                    setTimeout(executeNextBlock, 400); // Wait before starting next command
                });
            } else {
                currentBlock++;
                executeNextBlock();
            }
        } else {
            // Un-hide the live input block once execution script finishes
            const liveCursorBtn = document.getElementById('interactive-shell');
            if (liveCursorBtn) {
                liveCursorBtn.style.display = 'block';
                const inp = document.getElementById('terminal-input');
                if (inp) inp.focus();
            }
            window.scrollTo(0, document.body.scrollHeight);
        }
    }

    // Start the boot sequence
    setTimeout(executeNextBlock, 500);

    // 3. CTRL+C Handlers (Aesthetic feature)
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'c') {
            const liveCursorBlock = document.querySelector('.live-input');
            if (liveCursorBlock) {
                // Create a cancel line
                const cancelLine = document.createElement('div');
                cancelLine.className = 'prompt';
                cancelLine.innerHTML = `<span class="user">unni@6d-tech</span><span class="colon">:</span><span class="path">~</span><span class="char">$</span><span class="cmd-typed">^C</span>`;
                
                // Insert above current live cursor
                liveCursorBlock.parentNode.insertBefore(cancelLine, liveCursorBlock);
                window.scrollTo(0, document.body.scrollHeight);
            }
        }
    });

    // 4. Interactive Simulation Logic
    const terminalInput = document.getElementById('terminal-input');
    const terminalContent = document.getElementById('terminal-content');
    const interactiveShell = document.getElementById('interactive-shell');

    // Focus input when clicking anywhere on the terminal container
    document.querySelector('.terminal-container').addEventListener('click', () => {
        if (terminalInput) terminalInput.focus();
    });

    // Terminal State Machine variables
    let terminalState = 'READY';
    let pendingMail = null;

    // Store known files and commands for tab completion
    const knownCommands = ['help', 'clear', 'reload', 'whoami', 'date', 'echo', 'cat', 'grep', 'kubectl', 'ls'];
    const knownFiles = ['links', 'skills_and_expertise.json', 'portfolio.md', 'projects.sh', 'testimonials', '/etc/education.conf', '/var/log/career/evolution.log'];
    const allCompletions = [...knownCommands, ...knownFiles];

    if (terminalInput) {
        terminalInput.addEventListener('keydown', function(e) {
            if (e.key === 'Tab') {
                e.preventDefault(); // Prevent default tab behavior (moving focus)
                const currentTxt = this.value;
                const args = currentTxt.split(/\s+/);
                const lastArg = args[args.length - 1];

                if (lastArg) {
                    // Find matches
                    let matches;
                    if (args.length === 1) {
                         // completing a command
                         matches = knownCommands.filter(c => c.startsWith(lastArg));
                    } else if (args[0] === 'cat' || args[0] === 'ls' || args[0] === 'grep') {
                         // completing a file
                         matches = knownFiles.filter(f => f.startsWith(lastArg));
                    } else {
                         matches = allCompletions.filter(c => c.startsWith(lastArg));
                    }

                    if (matches.length === 1) {
                        // Single match, auto-complete it
                        args[args.length - 1] = matches[0];
                        this.value = args.join(' ') + ' '; // Add trailing space
                    } else if (matches.length > 1) {
                        // Multiple matches, show options
                        const cmdLogBlock = document.createElement('section');
                        cmdLogBlock.className = 'cmd-block';
                        cmdLogBlock.innerHTML = `
                            <div class="prompt">
                                <span class="user">unni@6d-tech</span><span class="colon">:</span><span class="path">~</span><span class="char">$</span>
                                <span class="cmd-typed" style="display:inline-block; margin-left: 8px;">${currentTxt}</span>
                            </div>
                            <div class="output">
                                <pre style="white-space: pre-wrap; margin:0; font-family: inherit;">${matches.join('  ')}</pre>
                            </div>
                        `;
                        terminalContent.insertBefore(cmdLogBlock, interactiveShell);
                        window.scrollTo(0, document.body.scrollHeight);
                        // Also complete the common prefix if any
                        const commonPrefix = getCommonPrefix(matches);
                        if(commonPrefix.length > lastArg.length) {
                             args[args.length - 1] = commonPrefix;
                             this.value = args.join(' ');
                        }
                    }
                }
            } else if (e.key === 'Enter') {
                const cmdLine = this.value.trim();
                this.value = '';
                
                if (terminalState === 'AWAITING_EMAIL') {
                    // Handle the interactive email prompt response
                    processEmailInput(cmdLine, pendingMail);
                    return;
                }

                // Add the user's command to the log for normal commands
                const cmdLogBlock = document.createElement('section');
                cmdLogBlock.className = 'cmd-block';
                cmdLogBlock.innerHTML = `
                    <div class="prompt">
                        <span class="user">unni@6d-tech</span><span class="colon">:</span><span class="path">~</span><span class="char">$</span>
                        <span class="cmd-typed" style="display:inline-block; margin-left: 8px;">${cmdLine}</span>
                    </div>
                `;
                terminalContent.insertBefore(cmdLogBlock, interactiveShell);

                if (cmdLine) {
                    processCommand(cmdLine, cmdLogBlock);
                }
                
                // Ensure scroll happens after output is added
                setTimeout(() => {
                    window.scrollTo(0, document.body.scrollHeight);
                    // Also scroll the terminal content if it has its own scrollbar
                    const termContainer = document.querySelector('.terminal-container');
                    if (termContainer) termContainer.scrollTop = termContainer.scrollHeight;
                }, 10);
            }
        });
    }

    // Helper function for tab completion common prefix
    function getCommonPrefix(words) {
        if (!words || words.length === 0) return '';
        let prefix = words[0];
        for (let i = 1; i < words.length; i++) {
            while (words[i].indexOf(prefix) !== 0) {
                prefix = prefix.substring(0, prefix.length - 1);
                if (prefix === '') return '';
            }
        }
        return prefix;
    }

    function processCommand(cmdLine, parentBlock) {
        // First check for piped commands like: echo "hi" | mail -s "Subject"
        if (cmdLine.includes('|') && cmdLine.toLowerCase().includes('mail -s')) {
            const parts = cmdLine.split('|');
            const echoPart = parts[0].trim();
            const mailPart = parts[1].trim();
            
            if (echoPart.startsWith('echo')) {
                // Extract message body from echo 'message' or echo "message"
                let body = echoPart.substring(4).trim();
                if ((body.startsWith('"') && body.endsWith('"')) || (body.startsWith("'") && body.endsWith("'"))) {
                    body = body.substring(1, body.length - 1);
                }
                
                // Extract subject from mail -s "Subject"
                let subject = "Portfolio Terminal message";
                const subjectMatch = mailPart.match(/-s\s+["']([^"']+)["']/);
                if (subjectMatch && subjectMatch[1]) {
                    subject = subjectMatch[1];
                }
                
                // Transition state to ask for email
                terminalState = 'AWAITING_EMAIL';
                pendingMail = { subject, body, parentBlock };
                
                // Print the prompt
                const askEmailBlock = document.createElement('div');
                askEmailBlock.className = 'output email-prompt-block';
                askEmailBlock.innerHTML = `
                    <div class="log-line mt-1" style="color: var(--term-cyan)">Mail daemon requests a return address.</div>
                    <div style="color: var(--term-text)">Please enter your email address (or type 'skip'):</div>
                `;
                parentBlock.appendChild(askEmailBlock);
                document.querySelector('.prompt-interactive .path').style.display = 'none';
                document.querySelector('.prompt-interactive .user').innerText = 'email';
                return; // Exit here, handled by next Enter key
            }
        }

        const args = cmdLine.split(/\s+/);
        const cmd = args[0].toLowerCase();
        let outputText = '';

        switch (cmd) {
            case 'help':
                outputText = "Available commands: help, clear, reload, whoami, date, echo [text], cat [file], grep [pattern], kubectl get [resource], ls, mail";
                break;
            case 'whoami':
                outputText = "unni";
                break;
            case 'date':
                outputText = new Date().toString();
                break;
            case 'echo':
                outputText = args.slice(1).join(' ');
                break;
            case 'ls':
                outputText = "links  skills_and_expertise.json  portfolio.md  projects.sh  testimonials";
                break;
            case 'cat':
                if (args[1] === 'skills_and_expertise.json') {
                    outputText = '{ "skills": ["Kubernetes (CKA)", "Linux / Unix", "DevOps", "Telecom BSS", "Python", "Bash"] }';
                } else if (args[1] === '/etc/education.conf') {
                    outputText = "[2008-2012] BTech, Electrical, Electronics and Communications - College of Engineering Poonjar\n[1994-2008] High School/Secondary Diplomas and Certificates - Sree Narayana Central School";
                } else if (args[1]) {
                    outputText = `cat: ${args[1]}: No such file or directory`;
                } else {
                    outputText = "cat: missing operand";
                }
                break;
            case 'grep':
                if (args.length < 2) {
                    outputText = "grep: missing operand";
                } else {
                    outputText = `(Matched 0 lines containing '${args[1]}')`;
                }
                break;
            case 'kubectl':
                if (args[1] === 'get' && (args[2] === 'pods' || args[2] === 'po')) {
                    outputText = "NAME                                READY   STATUS    RESTARTS   AGE\nportfolio-frontend-7f89c6d4-8p2xl   1/1     Running   0          45h\nbss-integration-svc-5c68b75f-xt9m   1/1     Running   0          12d";
                } else if (args[1] === 'get' && (args[2] === 'svc' || args[2] === 'services')) {
                     outputText = "NAME                  TYPE        CLUSTER-IP       PORT(S)   AGE\nportfolio-frontend    ClusterIP   10.96.45.18      80/TCP    45h\nbss-integration-svc   ClusterIP   10.104.112.44    80/TCP    12d";
                } else {
                    outputText = "kubectl controls the Kubernetes cluster manager.\n\nBasic Commands (Beginner):\n  get           Display one or many resources\n  describe      Show details of a specific resource or group of resources\n  logs          Print the logs for a container in a pod\n\nTry 'kubectl get pods' or 'kubectl get svc'";
                }
                break;
            case 'clear':
                const blocks = terminalContent.querySelectorAll('.cmd-block:not(.live-input)');
                blocks.forEach(b => b.remove());
                return; // Do not append output block
            case 'reload':
                outputText = "Reloading standard UI components...";
                outputText += "\nRestarting services...";
                setTimeout(() => {
                    location.reload();
                }, 800);
                break;
            case 'mail':
                outputText = `Usage: echo "message here" | mail -s "Subject"`;
                break;
            default:
                outputText = `bash: ${cmd}: command not found`;
        }

        const outputBlock = document.createElement('div');
        outputBlock.className = 'output';
        outputBlock.style.display = 'block';
        if(cmd === 'kubectl' && args[1] === 'get') {
             outputBlock.innerHTML = `<pre class="table-output" style="margin:0">${outputText}</pre>`;
        } else {
             outputBlock.innerHTML = `<pre style="white-space: pre-wrap; margin:0; font-family: inherit;">${outputText}</pre>`;
        }
        parentBlock.appendChild(outputBlock);
    }

    function processEmailInput(emailInput, mailData) {
        // Reset interactive prompt UI
        document.querySelector('.prompt-interactive .path').style.display = 'inline';
        document.querySelector('.prompt-interactive .user').innerText = 'unni@6d-tech';
        terminalState = 'READY';

        const email = emailInput.toLowerCase() === 'skip' ? 'terminal@guest.local' : emailInput;

        // Print what they typed into the active block
        const addedInput = document.createElement('div');
        addedInput.className = 'output';
        addedInput.innerHTML = `<span style="color:var(--term-text);">> ${emailInput}</span>`;
        mailData.parentBlock.appendChild(addedInput);

        handleMailCommand(mailData.subject, mailData.body, email, mailData.parentBlock);
        
        setTimeout(() => {
            window.scrollTo(0, document.body.scrollHeight);
            const termContainer = document.querySelector('.terminal-container');
            if (termContainer) termContainer.scrollTop = termContainer.scrollHeight;
        }, 10);
    }

    // Google Form Submission Handler
    function handleMailCommand(subject, body, email, parentBlock) {
        // Form endpoint
        const formUrl = "https://docs.google.com/forms/u/0/d/e/1FAIpQLSd3Eb41GKgtcLiVdjBjMwJnWp6OcBztT1Dj5MGqGAA_9dbSJA/formResponse";
        
        // Field IDs extracted from the DOM provided
        const nameField = "entry.211623658";
        const emailField = "entry.1803512635";
        const messageField = "entry.14503182";

        const formData = new FormData();
        formData.append(nameField, "Terminal Guest");
        formData.append(emailField, email); 
        formData.append(messageField, `Subject: ${subject}\n\n${body}`);

        // Displaying sending status
        const outputBlock = document.createElement('div');
        outputBlock.className = 'output';
        outputBlock.style.display = 'block';
        outputBlock.innerHTML = `<pre style="white-space: pre-wrap; margin:0; font-family: inherit; color: var(--term-amber);">Connecting to mail daemon...\nSending message...</pre>`;
        parentBlock.appendChild(outputBlock);
        
        window.scrollTo(0, document.body.scrollHeight);

        // Fetch API with no-cors to submit blindly to Google Forms
        fetch(formUrl, {
            method: 'POST',
            mode: 'no-cors',
            body: formData
        }).then(() => {
            setTimeout(() => {
                outputBlock.innerHTML = `<pre style="white-space: pre-wrap; margin:0; font-family: inherit; color: var(--term-green);">Message queued and sent successfully.</pre>`;
            }, 800);
        }).catch(err => {
            setTimeout(() => {
                outputBlock.innerHTML = `<pre style="white-space: pre-wrap; margin:0; font-family: inherit; color: var(--term-error);">mail: Error sending message. Network timeout.</pre>`;
            }, 800);
        });
    }

});
