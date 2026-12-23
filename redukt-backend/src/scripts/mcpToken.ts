// Erzeugt ein MCP-Token für einen Nutzer und gibt es einmalig aus (ersetzt ein altes).
// Lokal:  npm run mcp-token -- mail@example.com
// Docker: docker exec <container> node dist/scripts/mcpToken.js mail@example.com
import mongoose from 'mongoose';
import { User } from '#models';
import { hashMcpToken, newMcpToken } from '../mcp.ts';

const email = process.argv[2]?.toLowerCase();
if (!email) {
    console.error('Aufruf: mcpToken <email>');
    process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI as string, {
    dbName: 'recipe-scraper',
});
const token = newMcpToken();
const user = await User.findOneAndUpdate(
    { email },
    { mcpTokenHash: hashMcpToken(token) },
);
await mongoose.disconnect();

if (!user) {
    console.error(`Kein Nutzer mit ${email}`);
    process.exit(1);
}
console.log(token);
