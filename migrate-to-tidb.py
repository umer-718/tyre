import subprocess
import sys

dump_command = [
    "mysqldump",
    "--login-path=tyre-local",
    "--single-transaction",
    "--no-tablespaces",
    "--set-gtid-purged=OFF",
    "--column-statistics=0",
    "--skip-triggers",
    "--default-character-set=utf8mb4",
    "tyre_erp"
]

import_command = [
    "mysql",
    "--login-path=tyre-tidb",
    "--ssl-mode=VERIFY_IDENTITY",
    "--ssl-ca=D:\\tyre\\isrgrootx1.pem",
    "--default-character-set=utf8mb4",
    "tyre_erp"
]

print("Starting local MySQL dump...")

dump = subprocess.Popen(
    dump_command,
    stdout=subprocess.PIPE
)

target = subprocess.Popen(
    import_command,
    stdin=subprocess.PIPE
)

replacements = 0

try:
    for line in dump.stdout:
        replacements += line.count(b"_cp850")
        target.stdin.write(line.replace(b"_cp850", b"_utf8mb4"))

    target.stdin.close()
    target.stdin = None

except BrokenPipeError:
    print("TiDB closed the import connection unexpectedly.")
    dump.terminate()

finally:
    dump.stdout.close()

dump_result = dump.wait()
target_result = target.wait()

print("Character introducers corrected:", replacements)
print("Dump exit code:", dump_result)
print("TiDB import exit code:", target_result)

if dump_result == 0 and target_result == 0:
    print("MIGRATION COMPLETED SUCCESSFULLY")
else:
    print("MIGRATION FAILED. Do not rerun until the error is checked.")
    sys.exit(1)
