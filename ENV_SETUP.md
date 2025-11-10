# Environment Variables Setup

Create a `.env.local` file in the root directory with the following variables:

```
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=brainerhub
NODE_ENV=development
```

## Instructions

1. Copy the variables above
2. Create a file named `.env.local` in the project root
3. Paste the variables and update them according to your PostgreSQL configuration
4. Make sure your PostgreSQL database is running
5. Create the database if it doesn't exist: `createdb brainerhub`

## Note

The `.env.local` file is already included in `.gitignore` and will not be committed to version control.

