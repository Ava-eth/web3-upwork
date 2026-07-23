# Database Migration Instructions

## ⚠️ IMPORTANT: Run These Migrations Before Using New Features

The database schema needs to be updated to support the new features. Follow these steps:

## Step 1: Access Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to the **SQL Editor** section (left sidebar)

## Step 2: Run Migrations in Order

### Migration 1: Enhance Jobs Table
```sql
-- Copy and paste the entire content of:
database/migrations/001_enhance_jobs_table.sql
```

Click **Run** to execute.

### Migration 2: Create Trust Scores
```sql
-- Copy and paste the entire content of:
database/migrations/002_create_trust_scores.sql
```

Click **Run** to execute.

### Migration 3: Create Reviews & Milestones
```sql
-- Copy and paste the entire content of:
database/migrations/003_create_reviews_milestones.sql
```

Click **Run** to execute.

## Step 3: Verify Success

Run this query to check tables were created:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

You should see:
- organization_trust_scores
- freelancer_trust_scores
- trust_score_history
- milestones
- reviews
- verifications
- portfolio_items

## Step 4: Regenerate TypeScript Types

After migrations are complete, regenerate types:

```bash
npm run generate-types
```

Or manually:
```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/integrations/supabase/types.ts
```

## Troubleshooting

### Error: "relation already exists"
- Tables may have been created in a previous run
- Check if tables exist before running again
- Or run with `IF NOT EXISTS` clauses (already included)

### Error: "column already exists"
- The jobs table may have been partially migrated
- Check which columns exist: `\d jobs`
- Comment out columns that already exist

### Error: Permission denied
- Ensure you're logged in as the project owner
- Check RLS policies aren't blocking the operation

## Next Steps

Once migrations are complete:
1. Restart your development server
2. Test creating a job with new fields
3. UI will automatically use new fields

---

**Status**: Migrations prepared, waiting to be executed  
**Risk Level**: Low (all migrations use IF NOT EXISTS)  
**Estimated Time**: 2-3 minutes total
