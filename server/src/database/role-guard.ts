import type { PrismaClient } from '@prisma/client';

export interface RoleReport {
  is_superuser: boolean;
  can_create_role: boolean;
  can_create_db: boolean;
  can_replicate: boolean;
  bypasses_rls: boolean;
  can_create_in_database: boolean;
  can_create_in_schema: boolean;
  owns_database: boolean;
  owns_schema: boolean;
  owned_objects: number;
  has_elevated_membership: boolean;
  tls_in_use: boolean;
}

export class RoleCheckError extends Error {
  constructor(public readonly failedChecks: string[]) {
    super(`Runtime database role is not safe to use. Failed checks: ${failedChecks.join(', ')}. Run migrations with a separate migration role and connect the application with a restricted runtime role.`);
    this.name = 'RoleCheckError';
  }
}

// Returns the names of failed checks only; it never includes role names, URLs or credentials.
export function evaluateRoleReport(report: RoleReport): string[] {
  const failed: string[] = [];
  if (report.is_superuser) failed.push('superuser');
  if (report.can_create_role) failed.push('createrole');
  if (report.can_create_db) failed.push('createdb');
  if (report.can_replicate) failed.push('replication');
  if (report.bypasses_rls) failed.push('bypassrls');
  if (report.can_create_in_database) failed.push('database-create');
  if (report.can_create_in_schema) failed.push('schema-create');
  if (report.owns_database) failed.push('database-owner');
  if (report.owns_schema) failed.push('schema-owner');
  if (report.owned_objects > 0) failed.push('owns-objects');
  if (report.has_elevated_membership) failed.push('elevated-membership');
  if (!report.tls_in_use) failed.push('tls-not-in-use');
  return failed;
}

export async function assertRuntimeRoleSafe(prisma: Pick<PrismaClient, '$queryRaw'>): Promise<void> {
  const rows = await prisma.$queryRaw<RoleReport[]>`
    SELECT
      (r.rolsuper OR current_setting('is_superuser') = 'on') AS is_superuser,
      r.rolcreaterole AS can_create_role,
      r.rolcreatedb AS can_create_db,
      r.rolreplication AS can_replicate,
      r.rolbypassrls AS bypasses_rls,
      has_database_privilege(r.oid, current_database(), 'CREATE') AS can_create_in_database,
      COALESCE(has_schema_privilege(r.oid, current_schema(), 'CREATE'), false) AS can_create_in_schema,
      EXISTS (SELECT 1 FROM pg_database d WHERE d.datname = current_database() AND d.datdba = r.oid) AS owns_database,
      EXISTS (SELECT 1 FROM pg_namespace n WHERE n.nspname = current_schema() AND n.nspowner = r.oid) AS owns_schema,
      (
        (SELECT count(*) FROM pg_class c WHERE c.relowner = r.oid AND c.relnamespace NOT IN ('pg_catalog'::regnamespace, 'information_schema'::regnamespace))
        + (SELECT count(*) FROM pg_proc p WHERE p.proowner = r.oid AND p.pronamespace NOT IN ('pg_catalog'::regnamespace, 'information_schema'::regnamespace))
        + (SELECT count(*) FROM pg_type t WHERE t.typowner = r.oid AND t.typtype IN ('e', 'd', 'c') AND t.typnamespace NOT IN ('pg_catalog'::regnamespace, 'information_schema'::regnamespace))
      )::int AS owned_objects,
      EXISTS (
        SELECT 1 FROM pg_roles m
        WHERE m.oid <> r.oid AND pg_has_role(r.oid, m.oid, 'USAGE')
          AND (m.rolsuper OR m.rolcreaterole OR m.rolcreatedb OR m.rolreplication OR m.rolbypassrls
               OR m.rolname IN ('pg_execute_server_program', 'pg_read_server_files', 'pg_write_server_files', 'pg_write_all_data'))
      ) AS has_elevated_membership,
      COALESCE((SELECT s.ssl FROM pg_stat_ssl s WHERE s.pid = pg_backend_pid()), false) AS tls_in_use
    FROM pg_roles r
    WHERE r.rolname = current_user`;
  if (rows.length !== 1) throw new RoleCheckError(['role-not-found']);
  const failed = evaluateRoleReport(rows[0]);
  if (failed.length > 0) throw new RoleCheckError(failed);
}
