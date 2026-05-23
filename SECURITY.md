# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| 1.x | ✅ Yes |

## Security Design

dev-cleaner is designed with a defense-in-depth approach:

- **Shell injection prevention** — all filesystem paths are escaped with single-quote wrapping before being passed to `find` or `du`
- **Pattern validation** — cleaner patterns (e.g. `node_modules`) are validated to contain only alphanumeric, `.`, `-`, `_` characters before injection into shell commands
- **Path traversal prevention** — `--path` arguments are resolved and validated to be within `$HOME`; paths outside `$HOME` are rejected
- **No shell deletion** — `rm -rf` is never called via shell. All deletion uses Node.js `fs.rmSync()` exclusively
- **cleanCmd scope** — `cleanCmd` strings (e.g. `npm cache clean`) are static strings defined in bundled cleaner source, never constructed from user input or filesystem-derived data

## Reporting a Vulnerability

Please open a [GitHub Issue](https://github.com/khanhbkqt/dev-cleaner/issues) tagged `[security]` or email the maintainer directly.

Do **not** include working exploits or proof-of-concept code in public issues.

Expected response time: within 7 days.
