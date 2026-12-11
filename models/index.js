// Central list of TypeORM entities. Register every new model here.
import { User } from "./user.model.js";
import { Role } from "./role.model.js";
import { Management } from "./management.model.js";
import { Member } from "./memberProfile.model.js";
import { MemberProgress } from "./memberProgress.model.js";
import { Otp } from "./otp.model.js";
import { MembershipPlan } from "./membershipPlan.model.js";
import { TrainingType } from "./trainingType.model.js";
import { Subscription } from "./subscription.model.js";
import { Facility } from "./facility.model.js";
import { PlanFacility } from "./planFacility.model.js";

export const entities = [
  User,
  Role,
  Management,
  Member,
  MemberProgress,
  Otp,
  MembershipPlan,
  TrainingType,
  Subscription,
  Facility,
  PlanFacility,
];
