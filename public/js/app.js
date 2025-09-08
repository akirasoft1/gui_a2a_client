
const connectBtn = document.getElementById('connect-btn');
const serverUrlInput = document.getElementById('server-url');
const agentCardContainer = document.getElementById('agent-card-container');
const taskContainer = document.getElementById('task-container');

connectBtn.addEventListener('click', async () => {
    const serverUrl = serverUrlInput.value;

    try {
        const response = await fetch('/connect', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ serverUrl }),
        });

        const agentCard = await response.json();
        displayAgentCard(agentCard);
    } catch (error) {
        console.error(error);
        alert('Failed to connect to the A2A server.');
    }
});

function displayAgentCard(agentCard) {
    agentCardContainer.innerHTML = `
        <h2>${agentCard.name}</h2>
        <p>${agentCard.description}</p>
        <p><strong>Protocol Version:</strong> ${agentCard.protocolVersion}</p>
        <p><strong>URL:</strong> ${agentCard.url}</p>
    `;

    taskContainer.innerHTML = '';

    for (const skill of agentCard.skills || []) {
        const capability = skill.id;
        const capabilityDiv = document.createElement('div');
        capabilityDiv.classList.add('capability');

        capabilityDiv.innerHTML = `
            <h3>${skill.name}</h3>
            <p>${skill.description}</p>
            <p><strong>Examples:</strong> ${skill.examples?.join(', ') || 'None'}</p>
        `;

        const executeBtn = document.createElement('button');
        executeBtn.textContent = 'Execute';
        executeBtn.addEventListener('click', async () => {
            executeCapability(capability, {});
        });

        capabilityDiv.appendChild(executeBtn);
        taskContainer.appendChild(capabilityDiv);
    }
}

async function executeCapability(capability, args) {
    try {
        const response = await fetch('/execute', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ capability, args }),
        });

        const result = await response.json();
        displayTaskResult(capability, result);
    } catch (error) {
        console.error(error);
        alert('Failed to execute the capability.');
    }
}

function displayTaskResult(capability, result) {
    const taskResultDiv = document.createElement('div');
    taskResultDiv.classList.add('task-result');

    // Handle A2A protocol response structure
    if (result.error) {
        taskResultDiv.innerHTML = `
            <h3>${capability} - Error</h3>
            <p>Error Code: ${result.error.code}</p>
            <p>Message: ${result.error.message}</p>
            <pre>${JSON.stringify(result.error, null, 2)}</pre>
        `;
    } else if (result.result) {
        const task = result.result;
        let resultHTML = `<h3>${capability} - Task ID: ${task.id}</h3>`;
        
        if (task.status) {
            resultHTML += `<p><strong>State:</strong> ${task.status.state}</p>`;
            resultHTML += `<p><strong>Timestamp:</strong> ${task.status.timestamp}</p>`;
            
            switch (task.status.state) {
                case 'submitted':
                    resultHTML += '<p>Task has been submitted to the agent.</p>';
                    break;
                case 'working':
                    resultHTML += '<p>Agent is currently working on the task.</p>';
                    break;
                case 'input-required':
                    resultHTML += '<p>Agent requires additional input to complete the task.</p>';
                    if (task.artifacts) {
                        resultHTML += '<div><strong>Required Input:</strong>';
                        for (const artifact of task.artifacts) {
                            for (const part of artifact.parts || []) {
                                if (part.kind === 'text') {
                                    resultHTML += `<pre>${part.text}</pre>`;
                                }
                            }
                        }
                        resultHTML += '</div>';
                        
                        // Create credential input form
                        resultHTML += '<div class="credential-form">';
                        resultHTML += '<h4>Provide Credentials:</h4>';
                        resultHTML += '<div class="input-group">';
                        resultHTML += '<label for="dynatrace_environment">Dynatrace Environment URL:</label>';
                        resultHTML += '<input type="text" id="dynatrace_environment" placeholder="https://abc12345.apps.dynatrace.com" value="">';
                        resultHTML += '</div>';
                        resultHTML += '<div class="input-group">';
                        resultHTML += '<label for="dynatrace_token">Dynatrace API Token:</label>';
                        resultHTML += '<input type="password" id="dynatrace_token" placeholder="sometokenvalue" value="">';
                        resultHTML += '</div>';
                        resultHTML += `<button onclick="submitCredentials('${task.id}', '${task.contextId}')" class="submit-credentials-btn">Submit Credentials</button>`;
                        resultHTML += '</div>';
                    }
                    break;
                case 'completed':
                    resultHTML += '<p>Task completed successfully.</p>';
                    if (task.artifacts) {
                        resultHTML += '<div><strong>Results:</strong>';
                        for (const artifact of task.artifacts) {
                            for (const part of artifact.parts || []) {
                                if (part.kind === 'text') {
                                    resultHTML += `<pre>${part.text}</pre>`;
                                }
                            }
                        }
                        resultHTML += '</div>';
                    }
                    break;
                case 'canceled':
                    resultHTML += '<p>Task has been canceled.</p>';
                    break;
                case 'failed':
                    resultHTML += '<p>Task failed.</p>';
                    break;
                default:
                    resultHTML += `<p>Task state: ${task.status.state}</p>`;
            }
        }
        
        taskResultDiv.innerHTML = resultHTML;
    } else {
        taskResultDiv.innerHTML = `
            <h3>${capability} - Response</h3>
            <pre>${JSON.stringify(result, null, 2)}</pre>
        `;
    }

    taskContainer.appendChild(taskResultDiv);
}

async function submitCredentials(taskId, contextId) {
    const dynatraceEnvironment = document.getElementById('dynatrace_environment').value;
    const dynatraceToken = document.getElementById('dynatrace_token').value;
    
    if (!dynatraceEnvironment || !dynatraceToken) {
        alert('Please provide both Dynatrace environment URL and API token.');
        return;
    }
    
    try {
        const response = await fetch('/submit-credentials', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                taskId, 
                contextId,
                credentials: {
                    dynatrace_environment: dynatraceEnvironment,
                    dynatrace_token: dynatraceToken
                }
            }),
        });

        const result = await response.json();
        displayTaskResult('Credential Submission', result);
    } catch (error) {
        console.error(error);
        alert('Failed to submit credentials.');
    }
}
