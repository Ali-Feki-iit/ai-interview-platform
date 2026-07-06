from app.database.db import SessionLocal
from app.models.admin import Admin
from app.services.security_service import hash_password


db = SessionLocal()

admin_name = "admin"
admin_password = "admin123"

existing_admin = db.query(Admin).filter(Admin.name == admin_name).first()

if existing_admin:
    print("Admin already exists")
else:
    admin = Admin(
        name=admin_name,
        password_hash=hash_password(admin_password)
    )

    db.add(admin)
    db.commit()
    print("Admin created successfully")

db.close()