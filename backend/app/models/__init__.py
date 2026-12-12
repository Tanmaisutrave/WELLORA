"""
Import all models so SQLAlchemy metadata is fully populated
and Alembic can auto-generate migrations.
"""
from app.models.user import User, StudentProfile, CounsellorProfile, RefreshToken, UserRole, AvailabilityStatus
from app.models.appointment import Appointment, AppointmentType, AppointmentStatus
from app.models.counselling import (
    CounsellingRequest, CounsellingSession, CounsellingLocation,
    RequestStatus, RequestType, SessionStatus,
)
from app.models.chat import ChatConversation, ChatMessage, ConversationStatus
from app.models.mood import MoodEntry
from app.models.assessment import Assessment, AssessmentQuestion, AssessmentResponse, AssessmentType
from app.models.resource import Resource, SelfHelpActivity, ResourceCategory, ResourceType
from app.models.workshop import (
    Workshop, WorkshopRegistration, WorkshopAttendance,
    WorkshopCategory, WorkshopStatus, WorkshopMode, RegistrationStatus,
)
from app.models.training import (
    Training, TrainingEnrollment, TrainingProgress, Certificate,
    TrainingCategory, TrainingLevel, TrainingStatus, EnrollmentStatus,
)
from app.models.activity import (
    Activity, StudentActivity, Achievement, StudentAchievement,
    ActivityCategory, ActivityType, ActivityStatus,
)
from app.models.notification import Notification, NotificationCategory
from app.models.audit import AuditLog
from app.models.contact import ContactEnquiry, EnquiryStatus
from app.models.availability import (
    CounsellorAvailability, CounsellorUnavailableDate, AvailabilityPeriod,
)

__all__ = [
    "User", "StudentProfile", "CounsellorProfile", "RefreshToken",
    "UserRole", "AvailabilityStatus",
    "Appointment", "AppointmentType", "AppointmentStatus",
    "CounsellingRequest", "CounsellingSession", "CounsellingLocation",
    "RequestStatus", "RequestType", "SessionStatus",
    "ChatConversation", "ChatMessage", "ConversationStatus",
    "MoodEntry",
    "Assessment", "AssessmentQuestion", "AssessmentResponse", "AssessmentType",
    "Resource", "SelfHelpActivity", "ResourceCategory", "ResourceType",
    "Workshop", "WorkshopRegistration", "WorkshopAttendance",
    "WorkshopCategory", "WorkshopStatus", "WorkshopMode", "RegistrationStatus",
    "Training", "TrainingEnrollment", "TrainingProgress", "Certificate",
    "TrainingCategory", "TrainingLevel", "TrainingStatus", "EnrollmentStatus",
    "Activity", "StudentActivity", "Achievement", "StudentAchievement",
    "ActivityCategory", "ActivityType", "ActivityStatus",
    "Notification", "NotificationCategory",
    "AuditLog",
    "ContactEnquiry", "EnquiryStatus",
    "CounsellorAvailability", "CounsellorUnavailableDate", "AvailabilityPeriod",
]
