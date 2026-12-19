-- Table column DEFAULT private.uuid_generate_v7() evaluates under the inserting
-- role's privileges, so authenticated (and service_role) must be able to execute it.
GRANT EXECUTE ON FUNCTION private.uuid_generate_v7() TO authenticated;
