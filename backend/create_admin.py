import getpass
import os

from app.database.db import SessionLocal
from app.models.admin import Admin
from app.services.security_service import hash_password


def main() -> None:
    admin_name = os.getenv("ADMIN_NAME", "admin")
    admin_password = os.getenv("ADMIN_PASSWORD") or getpass.getpass(
        "Mot de passe du nouvel administrateur : "
    )
    if not admin_password.strip():
        raise SystemExit("Le mot de passe administrateur ne peut pas être vide.")

    db = SessionLocal()
    try:
        existing_admin = db.query(Admin).filter(Admin.name == admin_name).first()

        if existing_admin:
            print("Admin already exists")
            return

        admin = Admin(
            name=admin_name,
            password_hash=hash_password(admin_password),
        )

        db.add(admin)
        db.commit()
        print("Admin created successfully")
    finally:
        db.close()


if __name__ == "__main__":
    main()