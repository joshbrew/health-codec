/** Expected published wire models. Unknown source fields remain available; this is not exhaustive runtime schema validation. */
export interface MyFitnessPalExtensible {
    readonly [field: string]: unknown;
}
/** The lossless JSON parser represents unsafe integer tokens as decimal strings. */
export type MyFitnessPalNumber = number | `${bigint}`;
export type MyFitnessPalOpenString<T extends string> = T | (string & {});
export interface MyFitnessPalMeasuredValue extends MyFitnessPalExtensible {
    /** Native numeric value; unsafe JSON integer tokens are exact decimal strings. */
    readonly value: MyFitnessPalNumber | null;
    /** Native unit string; no implicit conversion is applied. */
    readonly unit: string;
}
export interface MyFitnessPalUserProfile extends MyFitnessPalExtensible {
    /** Native type field; retain the source representation. */
    readonly type: string;
    /** Native birthdate field; retain the source representation. */
    readonly birthdate?: string | null;
    /** Native sex field; retain the source representation. */
    readonly sex?: MyFitnessPalOpenString<'M' | 'F'> | null;
    /** Native activity factor field; retain the source representation. */
    readonly activity_factor?: MyFitnessPalOpenString<'sedentary' | 'lightly_active' | 'active' | 'very_active'> | null;
    /** Native height field; retain the source representation. */
    readonly height?: MyFitnessPalMeasuredValue | null;
    /** Native headline field; retain the source representation. */
    readonly headline?: string | null;
}
export interface MyFitnessPalAccount extends MyFitnessPalExtensible {
    /** Provider creation timestamp, retained in its native representation. */
    readonly created_at?: string | null;
    /** Provider modification timestamp, distinct from observation or receipt time. */
    readonly updated_at?: string | null;
}
export interface MyFitnessPalPrivacyPreferences extends MyFitnessPalExtensible {
    /** Native diary privacy setting; does not grant this host sharing authority. */
    readonly diary_visibility?: MyFitnessPalOpenString<'private' | 'public' | 'friends' | 'password'> | null;
}
export interface MyFitnessPalGoalPreferences extends MyFitnessPalExtensible {
    /** Native daily step goal field; retain the source representation. */
    readonly daily_step_goal?: MyFitnessPalNumber | null;
    /** Native daily energy goal field; retain the source representation. */
    readonly daily_energy_goal?: MyFitnessPalMeasuredValue | null;
}
export interface MyFitnessPalLocationPreferences extends MyFitnessPalExtensible {
    /** Preferred IANA time-zone name, such as America/Los_Angeles. */
    readonly time_zone?: string | null;
}
export interface MyFitnessPalDiaryPreferences extends MyFitnessPalExtensible {
    /** Customizable ordered meal labels; never assume a fixed meal vocabulary. */
    readonly meal_names?: readonly string[] | null;
}
export interface MyFitnessPalUser extends MyFitnessPalExtensible {
    /** Opaque provider identifier; not a username or local row ID. */
    readonly id: string;
    /** Native username field; retain the source representation. */
    readonly username?: string | null;
    /** Native profiles field; retain the source representation. */
    readonly profiles?: readonly MyFitnessPalUserProfile[] | null;
    /** Native account field; retain the source representation. */
    readonly account?: MyFitnessPalAccount | null;
    /** Native privacy preferences field; retain the source representation. */
    readonly privacy_preferences?: MyFitnessPalPrivacyPreferences | null;
    /** Native goal preferences field; retain the source representation. */
    readonly goal_preferences?: MyFitnessPalGoalPreferences | null;
    /** Native location preferences field; retain the source representation. */
    readonly location_preferences?: MyFitnessPalLocationPreferences | null;
    /** Native diary preferences field; retain the source representation. */
    readonly diary_preferences?: MyFitnessPalDiaryPreferences | null;
}
export interface MyFitnessPalNutritionalContents extends MyFitnessPalExtensible {
    /** Native energy object, normally calories or kilojoules; retain its unit. */
    readonly energy?: MyFitnessPalMeasuredValue | null;
    /** Grams, including the vendor's published tran_fat spelling. */
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly fat?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly saturated_fat?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly polyunsaturated_fat?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly monounsaturated_fat?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly tran_fat?: MyFitnessPalNumber | null;
    /** Milligrams. */
    /** Native nutrient quantity in milligrams. */
    readonly cholesterol?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in milligrams. */
    readonly sodium?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in milligrams. */
    readonly potassium?: MyFitnessPalNumber | null;
    /** Grams. */
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly carbohydrates?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly fiber?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly sugar?: MyFitnessPalNumber | null;
    /** Native nutrient quantity in grams; blank/null is not measured zero. */
    readonly protein?: MyFitnessPalNumber | null;
    /** Percent USRDA, not a nutrient mass. */
    /** Percentage of USRDA, not a nutrient mass. */
    readonly vitamin_a?: MyFitnessPalNumber | null;
    /** Percentage of USRDA, not a nutrient mass. */
    readonly vitamin_c?: MyFitnessPalNumber | null;
    /** Percentage of USRDA, not a nutrient mass. */
    readonly calcium?: MyFitnessPalNumber | null;
    /** Percentage of USRDA, not a nutrient mass. */
    readonly iron?: MyFitnessPalNumber | null;
}
export interface MyFitnessPalExercise extends MyFitnessPalExtensible {
    /** Opaque provider identifier; not a username or local row ID. */
    readonly id: string;
    /** Version of the exercise definition captured by this resource. */
    readonly version?: string | null;
    /** Native type field; retain the source representation. */
    readonly type?: MyFitnessPalOpenString<'cardio' | 'strength'> | null;
    /** Native description field; retain the source representation. */
    readonly description?: string | null;
    /** Native metabolic equivalent of task; no derived energy estimate is made. */
    readonly mets?: MyFitnessPalNumber | null;
    /** Whether the exercise belongs to the public catalog. */
    readonly public?: boolean | null;
}
export interface MyFitnessPalMeasurement extends MyFitnessPalExtensible {
    /** Opaque provider identifier; not a username or local row ID. */
    readonly id: string;
    /** Native type field; retain the source representation. */
    readonly type: string;
    /** Native numeric value; unsafe JSON integer tokens are exact decimal strings. */
    readonly value: MyFitnessPalNumber | null;
    /** Native unit string; no implicit conversion is applied. */
    readonly unit: string;
    /** Source calendar date; do not infer UTC or a time zone. */
    readonly date: string;
    /** Provider modification timestamp, distinct from observation or receipt time. */
    readonly updated_at?: string | null;
}
export interface MyFitnessPalDiary extends MyFitnessPalExtensible {
    /** Native type field; retain the source representation. */
    readonly type: MyFitnessPalOpenString<'diary_meal' | 'exercise' | 'exercise_entry' | 'steps' | 'steps_aggregate' | 'water'>;
    /** Source calendar date; do not infer UTC or a time zone. */
    readonly date: string;
    /** Opaque provider identifier; not a username or local row ID. */
    readonly id?: string | null;
    /** Source device identifier as supplied by MyFitnessPal. */
    readonly device_id?: string | null;
    /** Parent step-resource identifier when the source supplies one. */
    readonly parent_id?: string | null;
    /** Native tags field; retain the source representation. */
    readonly tags?: readonly string[] | null;
    /** Native nutritional contents field; retain the source representation. */
    readonly nutritional_contents?: MyFitnessPalNutritionalContents | null;
    /** Native start timestamp; any source offset is retained. */
    readonly start_time?: string | null; /** Seconds. */
    /** Elapsed duration in seconds. */
    readonly duration?: MyFitnessPalNumber | null;
    /** Native energy object, normally calories or kilojoules; retain its unit. */
    readonly energy?: MyFitnessPalMeasuredValue | null;
    /** User-defined meal label; meals can have no stable entry ID. */
    readonly diary_meal?: string | null;
    /** Native exercise field; retain the source representation. */
    readonly exercise?: MyFitnessPalExercise | null;
    /** Native steps field; retain the source representation. */
    readonly steps?: MyFitnessPalNumber | null; /** Deprecated source field. */
    /** Deprecated native exercise count; retained for older payloads. */
    readonly quantity?: MyFitnessPalNumber | null;
    /** Native strength-training set count. */
    readonly sets?: MyFitnessPalNumber | null;
    /** Native repetitions per set. */
    readonly reps_per_set?: MyFitnessPalNumber | null;
    /** Native measured weight with its own unit. */
    readonly weight_per_set?: MyFitnessPalMeasuredValue | null;
    /** Native measured distance with its own unit. */
    readonly distance?: MyFitnessPalMeasuredValue | null;
    /** Native max speed field; retain the source representation. */
    readonly max_speed?: MyFitnessPalMeasuredValue | null;
    /** Beats/minute. */
    /** Mean heart rate in beats per minute. */
    readonly avg_heart_rate?: MyFitnessPalNumber | null;
    /** Maximum heart rate in beats per minute. */
    readonly max_heart_rate?: MyFitnessPalNumber | null;
    /** Native measured elevation change; negative values are valid. */
    readonly elevation_change?: MyFitnessPalMeasuredValue | null;
    /** Whether this step aggregate represents the selected primary step source. */
    readonly primary?: boolean | null;
}
export interface MyFitnessPalSubscription extends MyFitnessPalExtensible {
    /** Opaque provider identifier; not a username or local row ID. */
    readonly id: string;
    /** Approved partner client identifier. */
    readonly client_id: string;
    /** OAuth-linked provider user identifier. */
    readonly user_id: string;
    /** Native content type field; retain the source representation. */
    readonly content_type: MyFitnessPalOpenString<'diary_meal' | 'diary_exercise' | 'measurements' | 'user_info'>;
    /** Provider creation timestamp, retained in its native representation. */
    readonly created_at?: string | null;
}
/** The dedicated water GET example is a bare object, distinct from item/items resources. */
export interface MyFitnessPalWater extends MyFitnessPalExtensible {
    readonly date: string;
    readonly cups?: MyFitnessPalNumber | null;
    readonly milliliters?: MyFitnessPalNumber | null;
}
export interface MyFitnessPalItem<T> extends MyFitnessPalExtensible {
    readonly item: T;
}
export interface MyFitnessPalItems<T> extends MyFitnessPalExtensible {
    readonly items: readonly T[];
}
export interface MyFitnessPalTokenResponse extends MyFitnessPalExtensible {
    readonly access_token: string;
    readonly token_type: string;
    readonly expires_in: number;
    readonly refresh_token?: string;
    readonly user_id: string;
    readonly scope?: string;
}
export interface MyFitnessPalOAuthError extends MyFitnessPalExtensible {
    readonly error: string;
    readonly error_description?: string;
    readonly error_uri?: string;
}
export interface MyFitnessPalNotification extends MyFitnessPalExtensible {
    readonly user_id: string;
    readonly item_type: MyFitnessPalOpenString<'diary_meal' | 'diary_exercise' | 'measurements' | 'user_info'>;
    readonly item_url: string;
}
