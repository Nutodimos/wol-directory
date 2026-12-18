export type ProfileTrack = "corporate" | "trade";
export type ProfileStatus = "pending" | "approved" | "rejected" | "paused";
export type RecommendationStatus = "pending" | "approved" | "rejected";
export type ServiceRequestStatus = "open" | "matched" | "closed";
export type AdminRole = "super_admin" | "admin";

export type PastJob = {
  title: string;
  description: string;
};

export type ProfileRow = {
  id: string;
  slug: string;
  created_at: string;
  full_name: string;
  phone_whatsapp: string;
  track: ProfileTrack;
  category: string;
  headline: string;
  years_experience: number;
  service_areas: string[];
  bio: string;
  past_jobs: PastJob[];
  avatar_url: string | null;
  work_photos: string[];
  cv_url: string | null;
  email: string | null;
  portfolio_url: string | null;
  skills: string[];
  education: string | null;
  availability: string[];
  is_verified: boolean;
  claims_church_member: boolean;
  status: ProfileStatus;
  recommendation_count: number;
  average_rating: number;
  reviewed_by_email?: string | null;
  reviewed_at?: string | null;
};

export type RecommendationRow = {
  id: string;
  profile_id: string;
  created_at: string;
  recommender_name: string;
  recommender_phone: string;
  note: string | null;
  rating: number;
  status: RecommendationStatus;
  reviewed_by_email?: string | null;
  reviewed_at?: string | null;
};

export type PublicRecommendationRow = {
  id: string;
  profile_id: string;
  created_at: string;
  recommender_name: string;
  note: string | null;
  rating: number;
};

export type ServiceRequestRow = {
  id: string;
  created_at: string;
  requester_name: string;
  requester_whatsapp: string;
  need_description: string;
  location: string;
  budget_or_urgency: string | null;
  is_public: boolean;
  status: ServiceRequestStatus;
  reviewed_by_email?: string | null;
  reviewed_at?: string | null;
};

export type PublicServiceRequestRow = {
  id: string;
  created_at: string;
  requester_name: string;
  need_description: string;
  location: string;
  budget_or_urgency: string | null;
};

export type ProfileEditTokenRow = {
  profile_id: string;
  token: string;
  created_at: string;
};

export type AdminUserRow = {
  user_id: string;
  email: string;
  role?: AdminRole;
  created_at: string;
};

export type ResolvedPitchRow = {
  requester_name: string;
  requester_whatsapp: string;
  need_description: string;
  location: string;
  profile_full_name: string;
  profile_slug: string;
  profile_headline: string;
  profile_is_verified: boolean;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id?: string;
          slug: string;
          created_at?: string;
          full_name: string;
          phone_whatsapp: string;
          track: ProfileTrack;
          category: string;
          headline: string;
          years_experience?: number;
          service_areas?: string[];
          bio?: string;
          past_jobs?: PastJob[];
          avatar_url?: string | null;
          work_photos?: string[];
          cv_url?: string | null;
          email?: string | null;
          portfolio_url?: string | null;
          skills?: string[];
          education?: string | null;
          availability?: string[];
          is_verified?: boolean;
          claims_church_member?: boolean;
          status?: ProfileStatus;
          recommendation_count?: number;
          average_rating?: number;
          reviewed_by_email?: string | null;
          reviewed_at?: string | null;
        };
        Update: {
          id?: string;
          slug?: string;
          created_at?: string;
          full_name?: string;
          phone_whatsapp?: string;
          track?: ProfileTrack;
          category?: string;
          headline?: string;
          years_experience?: number;
          service_areas?: string[];
          bio?: string;
          past_jobs?: PastJob[];
          avatar_url?: string | null;
          work_photos?: string[];
          cv_url?: string | null;
          email?: string | null;
          portfolio_url?: string | null;
          skills?: string[];
          education?: string | null;
          availability?: string[];
          is_verified?: boolean;
          claims_church_member?: boolean;
          status?: ProfileStatus;
          recommendation_count?: number;
          average_rating?: number;
          reviewed_by_email?: string | null;
          reviewed_at?: string | null;
        };
        Relationships: [];
      };
      recommendations: {
        Row: RecommendationRow;
        Insert: {
          id?: string;
          profile_id: string;
          created_at?: string;
          recommender_name: string;
          recommender_phone: string;
          note?: string | null;
          rating?: number;
          status?: RecommendationStatus;
          reviewed_by_email?: string | null;
          reviewed_at?: string | null;
        };
        Update: {
          id?: string;
          profile_id?: string;
          created_at?: string;
          recommender_name?: string;
          recommender_phone?: string;
          note?: string | null;
          rating?: number;
          status?: RecommendationStatus;
          reviewed_by_email?: string | null;
          reviewed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "recommendations_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      service_requests: {
        Row: ServiceRequestRow;
        Insert: {
          id?: string;
          created_at?: string;
          requester_name: string;
          requester_whatsapp: string;
          need_description: string;
          location: string;
          budget_or_urgency?: string | null;
          is_public?: boolean;
          status?: ServiceRequestStatus;
          reviewed_by_email?: string | null;
          reviewed_at?: string | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          requester_name?: string;
          requester_whatsapp?: string;
          need_description?: string;
          location?: string;
          budget_or_urgency?: string | null;
          is_public?: boolean;
          status?: ServiceRequestStatus;
          reviewed_by_email?: string | null;
          reviewed_at?: string | null;
        };
        Relationships: [];
      };
      profile_edit_tokens: {
        Row: ProfileEditTokenRow;
        Insert: {
          profile_id: string;
          token: string;
          created_at?: string;
        };
        Update: {
          profile_id?: string;
          token?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      admin_users: {
        Row: AdminUserRow;
        Insert: {
          user_id: string;
          email: string;
          role?: AdminRole;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          email?: string;
          role?: AdminRole;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      public_recommendations: {
        Row: PublicRecommendationRow;
        Relationships: [];
      };
      public_service_requests: {
        Row: PublicServiceRequestRow;
        Relationships: [];
      };
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_super_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      create_profile_with_token: {
        Args: {
          p_slug: string;
          p_full_name: string;
          p_phone_whatsapp: string;
          p_track: ProfileTrack;
          p_category: string;
          p_headline: string;
          p_years_experience: number;
          p_service_areas: string[];
          p_bio: string;
          p_past_jobs: PastJob[];
          p_avatar_url: string | null;
          p_work_photos: string[];
          p_cv_url: string | null;
          p_email: string | null;
          p_portfolio_url: string | null;
          p_skills: string[];
          p_education: string | null;
          p_availability: string[];
          p_claims_church_member: boolean;
        };
        Returns: Array<{ id: string; slug: string; edit_token: string }>;
      };
      resolve_service_request_pitch: {
        Args: {
          p_request_id: string;
          p_profile_id: string;
        };
        Returns: ResolvedPitchRow[];
      };
      register_profile_edit_token: {
        Args: {
          p_profile_id: string;
          p_token: string;
        };
        Returns: boolean;
      };
      rotate_profile_edit_token: {
        Args: {
          p_profile_id: string;
        };
        Returns: string;
      };
      get_profile_by_edit_token: {
        Args: {
          p_token: string;
        };
        Returns: ProfileRow[];
      };
      update_profile_by_edit_token: {
        Args: {
          p_token: string;
          p_full_name: string;
          p_phone_whatsapp: string;
          p_category: string;
          p_headline: string;
          p_years_experience: number;
          p_service_areas: string[];
          p_bio: string;
          p_past_jobs: PastJob[];
          p_avatar_url: string | null;
          p_work_photos: string[];
          p_cv_url: string | null;
          p_email: string | null;
          p_portfolio_url: string | null;
          p_skills: string[];
          p_education: string | null;
          p_availability: string[];
          p_pause_action?: string | null;
        };
        Returns: Array<{ id: string; slug: string; status: ProfileStatus }>;
      };
    };
    Enums: {
      profile_track: ProfileTrack;
      profile_status: ProfileStatus;
      recommendation_status: RecommendationStatus;
      service_request_status: ServiceRequestStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
