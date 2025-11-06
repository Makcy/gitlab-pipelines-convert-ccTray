# GitLab ccTray Adapter

A lightweight API adapter that converts GitLab pipeline statuses into the ccTray XML format, compatible with monitoring tools like ccMenu.

## Features

- Fetches all projects you have membership in via a GitLab personal access token
- Retrieves the latest pipeline for each project
- Maps GitLab statuses to ccTray `activity` and `lastBuildStatus`
- Exposes a ccTray XML endpoint for ccTray-compatible tools (e.g., ccMenu)
- Simple Express server with CORS enabled

## Installation & Run

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

Or use dev mode (auto-restart):
```bash
npm run dev
```

The service runs on port `4399` by default.

## API Usage

### ccTray XML Endpoint

```
GET /cc.xml?gitlab_url=YOUR_GITLAB_URL&access_token=YOUR_ACCESS_TOKEN
```

Query parameters:
- `gitlab_url`: Your GitLab instance URL (e.g., `https://gitlab.com` or `https://your-gitlab.example.com`). Do not include a trailing slash.
- `access_token`: GitLab personal access token.

### Health Check Endpoint

```
GET /health
```

Returns service status info.

## GitLab Personal Access Token

1. Log in to your GitLab instance
2. Go to Settings > Access Tokens
3. Create a new token with at least these scopes:
   - `read_api`
   - `read_repository`

## ccMenu Setup

Add a new project in ccMenu:

1. Open ccMenu
2. Click "+" to add a new project
3. Use the URL: `http://localhost:4399/cc.xml?gitlab_url=YOUR_GITLAB_URL&access_token=YOUR_ACCESS_TOKEN`
4. Set a refresh interval (recommended 5–10 minutes)

## Pipeline Status Mapping

| GitLab Status | ccTray Activity | ccTray lastBuildStatus |
|---------------|-----------------|------------------------|
| running       | Building        | Unknown                |
| pending       | Building        | Unknown                |
| success       | Sleeping        | Success                |
| failed        | Sleeping        | Failure                |
| canceled      | Sleeping        | Failure                |
| skipped       | Sleeping        | Success                |

## Environment Variables

- `PORT`: Server port (default: `4399`)

## Notes

- Ensure the access token has sufficient permissions to read projects
- A large number of projects can increase response time
- Set a reasonable ccMenu refresh interval to avoid frequent requests
- The adapter paginates projects (100 per page) and fetches the most recently updated pipeline

## Troubleshooting

1. Verify the GitLab URL is correct and does not include a trailing slash
2. Confirm the access token is valid and has the required scopes
3. Check server logs for detailed error information
4. Use the `/health` endpoint to check service status