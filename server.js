
import express from 'express';
import bodyParser from 'body-parser';
import { A2AClient } from '@a2a-js/sdk/client';

const app = express();
const port = 3000;

app.use(express.static('public'));
app.use(bodyParser.json());

let a2aClient;

const log = (message) => {
    console.log(`[${new Date().toISOString()}] ${message}`);
}

app.post('/connect', async (req, res) => {
    const { serverUrl } = req.body;
    log(`Received request to connect to A2A server at ${serverUrl}`);

    try {
        log('Fetching agent card directly...');
        const cardResponse = await fetch(`${serverUrl}/.well-known/agent-card.json`);
        if (!cardResponse.ok) {
            throw new Error(`Failed to fetch agent card: ${cardResponse.status} ${cardResponse.statusText}`);
        }
        const agentCard = await cardResponse.json();
        log('Agent card fetched successfully.');

        log('Creating A2A client from card...');
        // Convert legacy format to expected format
        const modernCard = {
            ...agentCard,
            interfaces: [{
                name: 'json-rpc',
                url: agentCard.url || serverUrl
            }]
        };
        
        a2aClient = new A2AClient(modernCard);
        log('A2A client created.');
        res.json(agentCard);
    } catch (error) {
        log(`Error connecting to A2A server: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

app.post('/execute', async (req, res) => {
    const { capability, args } = req.body;
    log(`Received request to execute capability: ${capability}`);
    log(`Arguments: ${JSON.stringify(args)}`);

    try {
        log('Executing capability...');
        log('Sending message to A2A agent...');
        const result = await a2aClient.sendMessage({
            message: {
                messageId: Date.now().toString(),
                role: 'user',
                parts: [{ type: 'text', text: `Execute capability: ${capability} with args: ${JSON.stringify(args)}` }]
            },
            configuration: {
                waitForResponse: true
            }
        });
        log('Task result received.');
        res.json(result);
    } catch (error) {
        log(`Error executing capability: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

app.post('/submit-credentials', async (req, res) => {
    const { taskId, contextId, credentials } = req.body;
    log(`Received request to submit credentials for task: ${taskId}, context: ${contextId}`);
    log(`Credentials: ${JSON.stringify(Object.keys(credentials))}`);

    try {
        log('Submitting credentials to A2A agent...');
        
        // Try multiple formats to see which one the agent accepts
        const credentialText = `dynatrace_environment=${credentials.dynatrace_environment}\ndynatrace_token=${credentials.dynatrace_token}`;
        
        const result = await a2aClient.sendMessage({
            message: {
                messageId: Date.now().toString(),
                role: 'user',
                contextId: contextId, // Use contextId instead of taskId
                parts: [{ 
                    type: 'text', 
                    text: credentialText
                }]
            },
            configuration: {
                waitForResponse: true
            }
        });
        log('Credential submission result received.');
        res.json(result);
    } catch (error) {
        log(`Error submitting credentials: ${error.message}`);
        res.status(500).json({ error: error.message });
    }
});

app.listen(port, () => {
    log(`Server listening at http://localhost:${port}`);
});
