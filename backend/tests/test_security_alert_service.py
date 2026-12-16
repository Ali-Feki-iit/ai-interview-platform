from app.services.security_alert_service import (
    GAZE_PITCH_DOWN_THRESHOLD_DEG,
    GAZE_PITCH_UP_THRESHOLD_DEG,
    GAZE_YAW_THRESHOLD_DEG,
    is_looking_away,
)


# ============================================================
# is_looking_away() — pure threshold check, no DB/state involved
# ============================================================

def test_facing_camera_is_not_looking_away():
    assert is_looking_away(yaw=0, pitch=0) is False


def test_small_glance_within_thresholds_is_not_looking_away():
    # A brief natural head movement well inside every threshold.
    assert is_looking_away(yaw=5, pitch=5) is False


def test_yaw_beyond_threshold_is_looking_away():
    assert is_looking_away(
        yaw=GAZE_YAW_THRESHOLD_DEG + 1,
        pitch=0,
    ) is True


def test_yaw_at_threshold_is_not_looking_away():
    # Strictly greater than the threshold, not greater-or-equal.
    assert is_looking_away(
        yaw=GAZE_YAW_THRESHOLD_DEG,
        pitch=0,
    ) is False


def test_negative_yaw_beyond_threshold_is_looking_away():
    # Turning left must trigger just like turning right (abs()).
    assert is_looking_away(
        yaw=-(GAZE_YAW_THRESHOLD_DEG + 1),
        pitch=0,
    ) is True


def test_pitch_down_beyond_threshold_is_looking_away():
    assert is_looking_away(
        yaw=0,
        pitch=GAZE_PITCH_DOWN_THRESHOLD_DEG + 1,
    ) is True


def test_pitch_up_beyond_threshold_is_looking_away():
    assert is_looking_away(
        yaw=0,
        pitch=-(GAZE_PITCH_UP_THRESHOLD_DEG + 1),
    ) is True


def test_pitch_asymmetry_down_is_more_sensitive_than_up():
    # A downward angle between the two thresholds must already trigger
    # (down is the more sensitive/stricter direction), while the same
    # magnitude upward must NOT trigger yet.
    angle = GAZE_PITCH_DOWN_THRESHOLD_DEG + 1

    assert angle <= GAZE_PITCH_UP_THRESHOLD_DEG, (
        "This test assumes the down threshold is lower than the up "
        "threshold — update it if that asymmetry changes."
    )

    assert is_looking_away(yaw=0, pitch=angle) is True
    assert is_looking_away(yaw=0, pitch=-angle) is False


def test_custom_thresholds_override_defaults():
    assert is_looking_away(
        yaw=10,
        pitch=0,
        yaw_threshold=5,
    ) is True
