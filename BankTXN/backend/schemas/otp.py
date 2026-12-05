from pydantic import BaseModel

class OTPVerify(BaseModel):
    email: str
    otp: str