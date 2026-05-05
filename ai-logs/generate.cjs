const fs = require('fs');
const path = require('path');

const logPath = 'C:\\Users\\visha\\.gemini\\antigravity\\brain\\c3a54fbf-8ead-4ae4-8018-00fecabb621a\\.system_generated\\logs\\overview.txt';
const outputPath = path.join(__dirname, 'antigravity-session.md');

try {
    const data = fs.readFileSync(logPath, 'utf8');
    const lines = data.split('\n').filter(l => l.trim());
    
    let markdown = '';
    
    lines.forEach(line => {
        try {
            const entry = JSON.parse(line);
            
            if (entry.type === 'USER_INPUT') {
                let content = entry.content;
                let prompt = '';
                
                // Try to find USER_REQUEST block
                const startTag = '<USER_REQUEST>';
                const endTag = '</USER_REQUEST>';
                const startIdx = content.indexOf(startTag);
                const endIdx = content.indexOf(endTag);
                
                if (startIdx !== -1 && endIdx !== -1) {
                    prompt = content.substring(startIdx + startTag.length, endIdx).trim();
                } else {
                    // Fallback: strip other known large blocks
                    prompt = content
                        .replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/g, '')
                        .replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/g, '')
                        .replace(/<[\s\S]*?>/g, '') // strip remaining tags
                        .trim();
                }
                
                if (prompt) {
                    markdown += `## Prompt\n${prompt}\n\n`;
                }
            } else if (entry.type === 'PLANNER_RESPONSE' && entry.content) {
                // Skip the "unsupported version" message if possible
                if (entry.content.includes('This version of Antigravity is no longer supported')) return;
                
                markdown += `## Response\n${entry.content}\n\n---\n\n`;
            }
        } catch (e) {
        }
    });

    if (!fs.existsSync(path.dirname(outputPath))) {
        fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    }
    
    fs.writeFileSync(outputPath, markdown);
    console.log(`Log generated at ${outputPath}`);
} catch (err) {
    console.error('Error generating log:', err);
}
