"""
Master v1 API router – registers all endpoint modules under /api/v1.
"""
from fastapi import APIRouter

from app.api.v1.endpoints import (
    auth, students, counsellors, admin,
    appointments, counselling, chat,
    resources, mood, assessments,
    workshops, trainings, activities,
    notifications, analytics, contact,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(students.router)
api_router.include_router(counsellors.router)
api_router.include_router(admin.router)
api_router.include_router(appointments.router)
api_router.include_router(counselling.router)
api_router.include_router(chat.router)
api_router.include_router(resources.router)
api_router.include_router(mood.router)
api_router.include_router(assessments.router)
api_router.include_router(workshops.router)
api_router.include_router(trainings.router)
api_router.include_router(activities.router)
api_router.include_router(notifications.router)
api_router.include_router(analytics.router)
api_router.include_router(contact.router)
