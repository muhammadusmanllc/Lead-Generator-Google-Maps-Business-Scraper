import { type User, type InsertUser, type Search, type InsertSearch, type Business, type InsertBusiness } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createSearch(search: InsertSearch): Promise<Search>;
  getSearch(id: string): Promise<Search | undefined>;
  updateSearchProgress(id: string, progress: Search["progress"]): Promise<void>;
  updateSearchStatus(id: string, status: string, completedAt?: Date): Promise<void>;
  getAllSearches(): Promise<Search[]>;
  
  createBusiness(business: InsertBusiness): Promise<Business>;
  getBusinessesBySearchId(searchId: string): Promise<Business[]>;
  updateBusiness(id: string, updates: Partial<Business>): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private searches: Map<string, Search>;
  private businesses: Map<string, Business>;

  constructor() {
    this.users = new Map();
    this.searches = new Map();
    this.businesses = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createSearch(insertSearch: InsertSearch): Promise<Search> {
    const id = randomUUID();
    const search: Search = {
      id,
      businessType: insertSearch.businessType,
      location: insertSearch.location,
      radius: insertSearch.radius ?? 25,
      maxResults: insertSearch.maxResults ?? 100,
      includeEmails: insertSearch.includeEmails ?? 1,
      includePhones: insertSearch.includePhones ?? 1,
      status: "pending",
      progress: {
        businessesFound: 0,
        websitesAnalyzed: 0,
        contactsExtracted: 0,
        qualifiedLeads: 0,
      },
      createdAt: new Date(),
      completedAt: null,
    };
    this.searches.set(id, search);
    return search;
  }

  async getSearch(id: string): Promise<Search | undefined> {
    return this.searches.get(id);
  }

  async updateSearchProgress(id: string, progress: Search["progress"]): Promise<void> {
    const search = this.searches.get(id);
    if (search) {
      search.progress = progress;
      this.searches.set(id, search);
    }
  }

  async updateSearchStatus(id: string, status: string, completedAt?: Date): Promise<void> {
    const search = this.searches.get(id);
    if (search) {
      search.status = status;
      if (completedAt) {
        search.completedAt = completedAt;
      }
      this.searches.set(id, search);
    }
  }

  async getAllSearches(): Promise<Search[]> {
    return Array.from(this.searches.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async createBusiness(insertBusiness: InsertBusiness): Promise<Business> {
    const id = randomUUID();
    const business: Business = {
      id,
      searchId: insertBusiness.searchId,
      name: insertBusiness.name,
      website: insertBusiness.website ?? null,
      category: insertBusiness.category,
      email: insertBusiness.email ?? null,
      phone: insertBusiness.phone ?? null,
      location: insertBusiness.location,
      rating: insertBusiness.rating ?? null,
      reviewCount: insertBusiness.reviewCount ?? null,
      analysisResults: (insertBusiness.analysisResults as any) ?? null,
      createdAt: new Date(),
    };
    this.businesses.set(id, business);
    return business;
  }

  async getBusinessesBySearchId(searchId: string): Promise<Business[]> {
    return Array.from(this.businesses.values()).filter(
      (business) => business.searchId === searchId
    );
  }

  async updateBusiness(id: string, updates: Partial<Business>): Promise<void> {
    const business = this.businesses.get(id);
    if (business) {
      Object.assign(business, updates);
      this.businesses.set(id, business);
    }
  }
}

export const storage = new MemStorage();
