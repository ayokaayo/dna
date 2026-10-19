#!/usr/bin/env node
/** Runs the DNA MCP server over stdio, for any MCP client. */
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { createServer } from "./server.ts"

await createServer().connect(new StdioServerTransport())
