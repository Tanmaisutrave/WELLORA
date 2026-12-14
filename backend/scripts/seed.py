"""
WELLORA Development Seed Script
================================
Inserts demo accounts and sample data for local development.
Run ONLY in development. Protected by SEED_ENABLED=true guard.

Demo credentials (NEVER use in production):
  Admin:      admin@wellora.edu       / Admin@1234
  Counsellor: counsellor@wellora.edu  / Counsel@1234
  Counsellor: dr.okafor@wellora.edu   / Counsel@1234
  Student:    student@wellora.edu     / Student@1234
  Student:    james.chen@wellora.edu  / Student@1234
"""
from __future__ import annotations

import sys
import os

# Allow running from the backend/ directory
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine
from app.core.config import settings
from app.core.security import hash_password
import app.models  # ensure all tables are registered
from app.models.user import User, UserRole, StudentProfile, CounsellorProfile, AvailabilityStatus
from app.models.availability import CounsellorAvailability, AvailabilityPeriod
from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
from app.models.counselling import CounsellingLocation
from app.models.resource import Resource, SelfHelpActivity, ResourceCategory, ResourceType, SelfHelpCategory, DifficultyLevel
from app.models.workshop import Workshop, WorkshopRegistration, WorkshopCategory, WorkshopStatus, WorkshopMode, RegistrationStatus
from app.models.training import Training, TrainingEnrollment, TrainingProgress, TrainingCategory, TrainingLevel, TrainingStatus, EnrollmentStatus
from app.models.activity import StudentActivity, Achievement, ActivityType, ActivityStatus
from app.models.notification import Notification, NotificationCategory
from app.models.assessment import Assessment, AssessmentQuestion, AssessmentType
from app.core.database import Base

NOW = "2026-12-11T09:00:00"
TODAY = "2026-12-11"


def run_seed():
    if not settings.SEED_ENABLED:
        print("SEED_ENABLED is false. Skipping seed. Set SEED_ENABLED=true in .env to seed dev data.")
        return

    if settings.ENVIRONMENT.lower() == "production":
        print("ERROR: Refusing to seed production database.")
        sys.exit(1)

    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        seed_database(db)
    except Exception as e:
        db.rollback()
        print(f"✗ Seed failed: {e}")
        raise
    finally:
        db.close()


def seed_database(db: Session) -> None:
    """Idempotently seed full dev data if empty, or ensure demo login accounts exist."""
    if not db.query(User).first():
        print("Seeding WELLORA development database...")
        _seed_users(db)
        _seed_counsellor_availability(db)
        _seed_locations(db)
        _seed_resources(db)
        _seed_assessments(db)
        _seed_workshops(db)
        _seed_trainings(db)
        _seed_activities(db)
        _seed_notifications(db)
        _seed_achievements(db)
        db.commit()
        print("✓ Seed complete.")
        return

    created = ensure_demo_users(db)
    if created:
        db.commit()
        print(f"✓ Restored {created} missing demo account(s).")
    else:
        print("Seed data already present. Skipping.")


def ensure_demo_users(db: Session) -> int:
    """Ensure the three demo login accounts (student, counsellor, admin) exist."""
    created = 0

    if not db.query(User).filter(User.email == "admin@wellora.edu").first():
        db.add(User(
            email="admin@wellora.edu",
            password_hash=hash_password("Admin@1234"),
            name="University Administrator",
            role=UserRole.ADMIN,
            phone="+1 (555) 100-0001",
            is_active=True,
            created_at=NOW,
            updated_at=NOW,
        ))
        created += 1

    if not db.query(User).filter(User.email == "counsellor@wellora.edu").first():
        cou1_user = User(
            email="counsellor@wellora.edu",
            password_hash=hash_password("Counsel@1234"),
            name="Dr. Sarah Mitchell",
            role=UserRole.COUNSELLOR,
            phone="+1 (555) 100-2001",
            is_active=True,
            created_at=NOW,
            updated_at=NOW,
        )
        db.add(cou1_user)
        db.flush()
        db.add(CounsellorProfile(
            user_id=cou1_user.id,
            title="Senior Counselling Psychologist",
            bio="Dr. Mitchell has over 12 years of experience supporting university students through academic and personal challenges.",
            experience_years=12,
            qualifications="PhD Clinical Psychology,MSc Counselling,BPS Chartered",
            specialisations="Anxiety,Depression,Academic Stress,Trauma",
            languages="English,Spanish",
            office_location="Wellbeing Centre, Block A",
            availability_status=AvailabilityStatus.AVAILABLE,
            rating=4.9,
            total_sessions=847,
            created_at=NOW,
            updated_at=NOW,
        ))
        created += 1

    if not db.query(User).filter(User.email == "student@wellora.edu").first():
        stu_user = User(
            email="student@wellora.edu",
            password_hash=hash_password("Student@1234"),
            name="Aisha Patel",
            role=UserRole.STUDENT,
            is_active=True,
            created_at=NOW,
            updated_at=NOW,
        )
        db.add(stu_user)
        db.flush()
        sid = "SU2024001"
        if db.query(StudentProfile).filter(StudentProfile.student_number == sid).first():
            sid = f"DEMO{stu_user.id:04d}"
        db.add(StudentProfile(
            user_id=stu_user.id,
            student_number=sid,
            department="Computer Science",
            year_of_study="3rd Year",
            wellbeing_score=72.0,
            created_at=NOW,
            updated_at=NOW,
        ))
        created += 1

    return created


def _seed_users(db: Session):
    # Admin
    admin = User(
        email="admin@wellora.edu",
        password_hash=hash_password("Admin@1234"),
        name="University Administrator",
        role=UserRole.ADMIN,
        phone="+1 (555) 100-0001",
        is_active=True,
        created_at=NOW, updated_at=NOW,
    )
    db.add(admin)
    db.flush()

    # Counsellors
    cou1_user = User(
        email="counsellor@wellora.edu",
        password_hash=hash_password("Counsel@1234"),
        name="Dr. Sarah Mitchell",
        role=UserRole.COUNSELLOR,
        phone="+1 (555) 100-2001",
        is_active=True,
        created_at=NOW, updated_at=NOW,
    )
    db.add(cou1_user)
    db.flush()
    cou1 = CounsellorProfile(
        user_id=cou1_user.id,
        title="Senior Counselling Psychologist",
        bio="Dr. Mitchell has over 12 years of experience supporting university students through academic and personal challenges.",
        experience_years=12,
        qualifications="PhD Clinical Psychology,MSc Counselling,BPS Chartered",
        specialisations="Anxiety,Depression,Academic Stress,Trauma",
        languages="English,Spanish",
        office_location="Wellbeing Centre, Block A",
        availability_status=AvailabilityStatus.AVAILABLE,
        rating=4.9, total_sessions=847,
        created_at=NOW, updated_at=NOW,
    )
    db.add(cou1)

    cou2_user = User(
        email="dr.okafor@wellora.edu",
        password_hash=hash_password("Counsel@1234"),
        name="Dr. Emeka Okafor",
        role=UserRole.COUNSELLOR,
        phone="+1 (555) 100-2002",
        is_active=True,
        created_at=NOW, updated_at=NOW,
    )
    db.add(cou2_user)
    db.flush()
    cou2 = CounsellorProfile(
        user_id=cou2_user.id,
        title="Counselling Psychologist",
        bio="Dr. Okafor brings a holistic, culturally sensitive approach to student counselling.",
        experience_years=8,
        qualifications="DClinPsy,MSc Mental Health,BACP Accredited",
        specialisations="Mindfulness,Stress Management,Identity & Diversity,Relationships",
        languages="English,Igbo,French",
        office_location="Wellbeing Centre, Block B",
        availability_status=AvailabilityStatus.AVAILABLE,
        rating=4.8, total_sessions=612,
        created_at=NOW, updated_at=NOW,
    )
    db.add(cou2)
    db.flush()

    # Students
    students_data = [
        ("student@wellora.edu", "Aisha Patel", "SU2024001", "Computer Science", "3rd Year", 72.0),
        ("james.chen@wellora.edu", "James Chen", "SU2024002", "Psychology", "2nd Year", 65.0),
        ("sofia.m@wellora.edu", "Sofia Martinez", "SU2024003", "Business Administration", "4th Year", 80.0),
        ("liam.o@wellora.edu", "Liam O'Brien", "SU2024004", "Engineering", "1st Year", 58.0),
        ("priya.k@wellora.edu", "Priya Krishnamurthy", "SU2024005", "Medicine", "3rd Year", 70.0),
    ]
    student_profiles = []
    for email, name, sid, dept, year, wb in students_data:
        u = User(
            email=email,
            password_hash=hash_password("Student@1234"),
            name=name, role=UserRole.STUDENT,
            is_active=True, created_at=NOW, updated_at=NOW,
        )
        db.add(u)
        db.flush()
        sp = StudentProfile(
            user_id=u.id, student_number=sid,
            department=dept, year_of_study=year,
            wellbeing_score=wb,
            created_at=NOW, updated_at=NOW,
        )
        db.add(sp)
        db.flush()
        student_profiles.append(sp)

    # Sample appointments (using cou1 and first two students)
    db.flush()
    apt1 = Appointment(
        student_id=student_profiles[0].id,
        counsellor_id=cou1.id,
        appointment_type=AppointmentType.FACE_TO_FACE,
        status=AppointmentStatus.CONFIRMED,
        appointment_date="2026-12-15",
        appointment_time="10:00",
        duration_minutes=50,
        location="Wellbeing Centre, Room A104",
        student_notes="Initial consultation session",
        created_at=NOW, updated_at=NOW,
    )
    apt2 = Appointment(
        student_id=student_profiles[0].id,
        counsellor_id=cou2.id,
        appointment_type=AppointmentType.CHAT,
        status=AppointmentStatus.COMPLETED,
        appointment_date="2026-12-05",
        appointment_time="14:00",
        duration_minutes=40,
        created_at=NOW, updated_at=NOW,
    )
    apt3 = Appointment(
        student_id=student_profiles[1].id,
        counsellor_id=cou1.id,
        appointment_type=AppointmentType.FACE_TO_FACE,
        status=AppointmentStatus.CONFIRMED,
        appointment_date="2026-12-15",
        appointment_time="11:00",
        duration_minutes=50,
        location="Wellbeing Centre, Room A104",
        created_at=NOW, updated_at=NOW,
    )
    db.add_all([apt1, apt2, apt3])
    print("  ✓ Users and appointments seeded")


def _seed_counsellor_availability(db: Session):
    profiles = db.query(CounsellorProfile).all()
    defaults = [
        (AvailabilityPeriod.MORNING, "09:00", "12:00", True),
        (AvailabilityPeriod.AFTERNOON, "13:00", "17:00", True),
        (AvailabilityPeriod.EVENING, "17:00", "19:00", False),
    ]
    for cp in profiles:
        for dow in range(7):
            is_weekday = dow < 5
            for period, s_t, e_t, enabled in defaults:
                db.add(CounsellorAvailability(
                    counsellor_id=cp.id,
                    day_of_week=dow,
                    period=period,
                    start_time=s_t,
                    end_time=e_t,
                    is_enabled=(enabled if is_weekday else False),
                    is_active=is_weekday,
                    timezone="UTC",
                    created_at=NOW,
                    updated_at=NOW,
                ))
    print("  ✓ Counsellor weekly availability seeded")


def _seed_locations(db: Session):
    locations = [
        CounsellingLocation(
            name="Main Wellbeing Centre",
            building="Health & Wellbeing Building",
            floor="Ground Floor",
            room="Block A, Rooms 101–110",
            phone="+1 (555) 100-5000",
            email="wellbeing@university.edu",
            hours="Mon–Fri: 8:30 AM – 6:00 PM",
            counsellor_names="Dr. Sarah Mitchell",
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
        CounsellingLocation(
            name="Student Union Counselling Annex",
            building="Student Union Building",
            floor="Level 2",
            room="Room SU-205",
            phone="+1 (555) 100-5100",
            email="su-wellbeing@university.edu",
            hours="Mon–Thu: 10:00 AM – 4:00 PM",
            counsellor_names="Dr. Lisa Chen",
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
        CounsellingLocation(
            name="East Campus Wellness Hub",
            building="Sciences Complex",
            floor="First Floor",
            room="Room SC-B102",
            phone="+1 (555) 100-5200",
            email="east-wellness@university.edu",
            hours="Tue, Thu: 9:00 AM – 5:00 PM",
            counsellor_names="Dr. Emeka Okafor",
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
    ]
    db.add_all(locations)
    print("  ✓ Campus locations seeded")


def _seed_resources(db: Session):
    resources = [
        Resource(
            title="Understanding and Managing Anxiety in University",
            description="A comprehensive guide to identifying anxiety triggers and evidence-based strategies.",
            category=ResourceCategory.ANXIETY, resource_type=ResourceType.GUIDE,
            author="Dr. Sarah Mitchell", read_time_minutes=8,
            tags=["anxiety", "coping", "university-life"],
            published_at="2026-10-15", is_featured=True, is_active=True,
            created_at=NOW, updated_at=NOW,
        ),
        Resource(
            title="Sleep, Stress & Academic Performance",
            description="Explore the science behind sleep and academic success.",
            category=ResourceCategory.SLEEP, resource_type=ResourceType.ARTICLE,
            author="Dr. Lisa Chen", read_time_minutes=6,
            tags=["sleep", "academic-performance"],
            published_at="2026-11-01", is_featured=True, is_active=True,
            created_at=NOW, updated_at=NOW,
        ),
        Resource(
            title="Crisis Support & What to Do If You're Struggling",
            description="A clear, compassionate guide on crisis situations and emergency contacts.",
            category=ResourceCategory.CRISIS, resource_type=ResourceType.GUIDE,
            author="WELLORA Safety Team", read_time_minutes=4,
            tags=["crisis", "emergency", "support"],
            published_at="2026-08-01", is_featured=True, is_active=True,
            created_at=NOW, updated_at=NOW,
        ),
    ]
    activities = [
        SelfHelpActivity(
            title="5-Minute Body Scan Meditation",
            description="A quick guided body scan to release physical tension.",
            category=SelfHelpCategory.MEDITATION, duration_minutes=10,
            difficulty=DifficultyLevel.EASY,
            instructions=["Find a comfortable position", "Close your eyes", "Scan from head to feet"],
            benefits=["Reduces tension", "Calms the nervous system"],
            tags=["meditation", "relaxation"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
        SelfHelpActivity(
            title="Box Breathing (4-4-4-4)",
            description="A powerful breathing technique used to control stress.",
            category=SelfHelpCategory.BREATHING, duration_minutes=5,
            difficulty=DifficultyLevel.EASY,
            instructions=["Exhale completely", "Inhale for 4 counts", "Hold for 4", "Exhale for 4"],
            benefits=["Reduces anxiety", "Improves focus"],
            tags=["breathing", "anxiety"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
        SelfHelpActivity(
            title="Gratitude Journaling",
            description="A research-backed journaling practice that builds resilience.",
            category=SelfHelpCategory.JOURNALING, duration_minutes=10,
            difficulty=DifficultyLevel.EASY,
            instructions=["Find a quiet space", "Write 3 things you are grateful for", "Reflect on one positive moment"],
            benefits=["Builds optimism", "Reduces stress"],
            tags=["journaling", "gratitude"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
    ]
    db.add_all(resources)
    db.add_all(activities)
    print("  ✓ Resources and self-help activities seeded")


def _seed_assessments(db: Session):
    phq9 = Assessment(
        title="PHQ-9 Depression Screening",
        description="Standardised 9-item questionnaire for depression severity.",
        assessment_type=AssessmentType.PHQ9, estimated_minutes=5, is_active=True,
        created_at=NOW, updated_at=NOW,
    )
    db.add(phq9)
    db.flush()
    phq9_questions = [
        "Little interest or pleasure in doing things",
        "Feeling down, depressed, or hopeless",
        "Trouble falling or staying asleep, or sleeping too much",
        "Feeling tired or having little energy",
        "Poor appetite or overeating",
        "Feeling bad about yourself",
        "Trouble concentrating on things",
        "Moving or speaking so slowly that other people could have noticed",
        "Thoughts that you would be better off dead or of hurting yourself",
    ]
    opts = [{"value": 0, "label": "Not at all"}, {"value": 1, "label": "Several days"},
            {"value": 2, "label": "More than half the days"}, {"value": 3, "label": "Nearly every day"}]
    for i, text in enumerate(phq9_questions):
        db.add(AssessmentQuestion(assessment_id=phq9.id, text=text, order=i, options=opts, created_at=NOW))

    gad7 = Assessment(
        title="GAD-7 Anxiety Assessment",
        description="Standardised 7-item anxiety questionnaire.",
        assessment_type=AssessmentType.GAD7, estimated_minutes=5, is_active=True,
        created_at=NOW, updated_at=NOW,
    )
    db.add(gad7)
    db.flush()
    gad7_questions = [
        "Feeling nervous, anxious or on edge",
        "Not being able to stop or control worrying",
        "Worrying too much about different things",
        "Trouble relaxing",
        "Being so restless that it is hard to sit still",
        "Becoming easily annoyed or irritable",
        "Feeling afraid as if something awful might happen",
    ]
    for i, text in enumerate(gad7_questions):
        db.add(AssessmentQuestion(assessment_id=gad7.id, text=text, order=i, options=opts, created_at=NOW))

    print("  ✓ Assessments seeded")


def _seed_workshops(db: Session):
    workshops = [
        Workshop(
            title="Managing Academic Stress & Exam Anxiety",
            description="Practical workshop on stress management during exams.",
            facilitator="Dr. Sarah Mitchell",
            category=WorkshopCategory.STRESS_MANAGEMENT,
            workshop_date="2026-12-18", workshop_time="10:00",
            duration_minutes=120, location="Lecture Hall B, Building 3",
            mode=WorkshopMode.IN_PERSON, capacity=40, registered_count=32,
            status=WorkshopStatus.UPCOMING,
            tags=["exam-stress", "anxiety", "coping"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
        Workshop(
            title="Introduction to Mindfulness & Meditation",
            description="Beginner-friendly mindfulness workshop.",
            facilitator="Dr. Emeka Okafor",
            category=WorkshopCategory.MINDFULNESS,
            workshop_date="2026-12-20", workshop_time="14:00",
            duration_minutes=90, location="Wellness Room, Student Centre",
            mode=WorkshopMode.IN_PERSON, capacity=25, registered_count=20,
            status=WorkshopStatus.UPCOMING,
            tags=["mindfulness", "meditation"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
        Workshop(
            title="Sleep Better: Strategies for Students",
            description="Sleep hygiene for university students.",
            facilitator="Mr. James Wilson",
            category=WorkshopCategory.SLEEP,
            workshop_date="2026-12-10", workshop_time="15:00",
            duration_minutes=60, location="Seminar Room 2A",
            mode=WorkshopMode.IN_PERSON, capacity=30, registered_count=28,
            status=WorkshopStatus.COMPLETED,
            tags=["sleep", "health"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
    ]
    db.add_all(workshops)
    print("  ✓ Workshops seeded")


def _seed_trainings(db: Session):
    trainings = [
        Training(
            title="Mental Health First Aid for Students",
            description="Comprehensive training on identifying and responding to mental illness.",
            category=TrainingCategory.MENTAL_HEALTH_LITERACY,
            instructor="Dr. Sarah Mitchell & Dr. Emeka Okafor",
            duration_hours=12, module_count=6,
            level=TrainingLevel.BEGINNER,
            enrolled_count=48, capacity=50,
            start_date="2026-12-01", end_date="2027-01-15",
            status=TrainingStatus.ACTIVE,
            tags=["first-aid", "certificate"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
        Training(
            title="Mindfulness-Based Stress Reduction (MBSR)",
            description="8-week evidence-based mindfulness programme.",
            category=TrainingCategory.MINDFULNESS_FACILITATOR,
            instructor="Dr. Emeka Okafor",
            duration_hours=24, module_count=8,
            level=TrainingLevel.BEGINNER,
            enrolled_count=35, capacity=40,
            start_date="2026-11-01", end_date="2026-12-27",
            status=TrainingStatus.ACTIVE,
            tags=["mindfulness", "MBSR"],
            is_active=True, created_at=NOW, updated_at=NOW,
        ),
    ]
    db.add_all(trainings)
    print("  ✓ Trainings seeded")


def _seed_activities(db: Session):
    # Get student profile IDs
    from sqlalchemy import text
    sp = db.execute(text("SELECT id FROM student_profiles LIMIT 1")).fetchone()
    if not sp:
        return
    sp_id = sp[0]

    activities = [
        StudentActivity(
            student_id=sp_id, title="Counselling Session",
            description="Face-to-face counselling appointment",
            activity_type=ActivityType.APPOINTMENT, category="Counselling",
            status=ActivityStatus.COMPLETED, activity_date="2026-11-25",
            duration_minutes=50, points_earned=20, is_self_reported=False,
            created_at=NOW, updated_at=NOW,
        ),
        StudentActivity(
            student_id=sp_id, title="Box Breathing Exercise",
            description="Completed breathing exercise session",
            activity_type=ActivityType.SELF_HELP, category="Self-Help",
            status=ActivityStatus.COMPLETED, activity_date="2026-12-09",
            duration_minutes=10, points_earned=5, is_self_reported=True,
            created_at=NOW, updated_at=NOW,
        ),
        StudentActivity(
            student_id=sp_id, title="Weekly Mood Assessment",
            description="Completed wellbeing mood tracking",
            activity_type=ActivityType.ASSESSMENT, category="Assessment",
            status=ActivityStatus.COMPLETED, activity_date="2026-12-07",
            duration_minutes=5, points_earned=5, is_self_reported=True,
            created_at=NOW, updated_at=NOW,
        ),
    ]
    db.add_all(activities)
    print("  ✓ Sample student activities seeded")


def _seed_notifications(db: Session):
    from sqlalchemy import select
    # Get user IDs using ORM enum values
    stu = db.execute(select(User.id).where(User.role == UserRole.STUDENT).limit(1)).scalar_one_or_none()
    adm = db.execute(select(User.id).where(User.role == UserRole.ADMIN).limit(1)).scalar_one_or_none()
    cou = db.execute(select(User.id).where(User.role == UserRole.COUNSELLOR).limit(1)).scalar_one_or_none()
    if not stu:
        return

    notifs = [
        Notification(
            user_id=stu, title="Appointment Confirmed",
            message="Your face-to-face session on Dec 15 at 10:00 AM has been confirmed.",
            category=NotificationCategory.APPOINTMENT, is_read=False,
            action_url="/student/appointments",
            created_at=NOW, updated_at=NOW,
        ),
        Notification(
            user_id=stu, title="Workshop Reminder",
            message='"Managing Academic Stress" workshop is in 7 days.',
            category=NotificationCategory.WORKSHOP, is_read=False,
            action_url="/student/workshops",
            created_at=NOW, updated_at=NOW,
        ),
    ]
    if adm:
        notifs.append(Notification(
            user_id=adm, title="Weekly Engagement Report Ready",
            message="The weekly platform engagement report for Dec 5–11 is now available.",
            category=NotificationCategory.SYSTEM, is_read=False,
            action_url="/admin/analytics",
            created_at=NOW, updated_at=NOW,
        ))
    if cou:
        notifs.append(Notification(
            user_id=cou, title="New Appointment Request",
            message="You have a pending appointment request.",
            category=NotificationCategory.APPOINTMENT, is_read=False,
            action_url="/counsellor/sessions",
            created_at=NOW, updated_at=NOW,
        ))
    db.add_all(notifs)
    print("  ✓ Notifications seeded")


def _seed_achievements(db: Session):
    achievements = [
        Achievement(title="First Step", description="Completed your first wellbeing activity",
                    icon="🌱", category="Getting Started", trigger_type="total_activities", trigger_value=1,
                    is_active=True, created_at=NOW, updated_at=NOW),
        Achievement(title="Mindful Explorer", description="Completed 5 self-help activities",
                    icon="🧘", category="Self-Help", trigger_type="self_help_activities", trigger_value=5,
                    is_active=True, created_at=NOW, updated_at=NOW),
        Achievement(title="Workshop Enthusiast", description="Attended 3 workshops",
                    icon="🎯", category="Workshops", trigger_type="workshops_attended", trigger_value=3,
                    is_active=True, created_at=NOW, updated_at=NOW),
        Achievement(title="Learning Champion", description="Enrolled in a specialised training programme",
                    icon="📚", category="Training", trigger_type="trainings_enrolled", trigger_value=1,
                    is_active=True, created_at=NOW, updated_at=NOW),
        Achievement(title="Wellbeing Warrior", description="Complete 20 total activities",
                    icon="🏆", category="Milestone", trigger_type="total_activities", trigger_value=20,
                    is_active=True, created_at=NOW, updated_at=NOW),
        Achievement(title="Certified Graduate", description="Complete a full training programme",
                    icon="🎓", category="Certification", trigger_type="trainings_completed", trigger_value=1,
                    is_active=True, created_at=NOW, updated_at=NOW),
    ]
    db.add_all(achievements)
    print("  ✓ Achievements seeded")


if __name__ == "__main__":
    run_seed()
