from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ArticleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    source: str
    title: str
    url: str
    summary: str
    ai_summary: str
    score: int
    comments: int
    sentiment: float
    topics: str
    published_at: datetime


class DigestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    period: str
    content: str
    generated_by: str
    article_count: int
    created_at: datetime


class TrendOut(BaseModel):
    topic: str
    headline: str = ""
    mentions: int
    previous_mentions: int
    growth: float
    sentiment: float
    hype_score: float
    status: str


class TopicHistoryPoint(BaseModel):
    date: str
    mentions: int
    sentiment: float


class InsightDriver(BaseModel):
    title: str
    url: str
    source: str
    score: int
    sentiment: float
    ai_summary: str


class InsightOut(BaseModel):
    topic: str
    status: str
    mentions: int
    previous_mentions: int
    growth: float
    sentiment: float
    reason: str
    takeaway: str
    drivers: list[InsightDriver]
    generated_by: str


class NotificationOut(BaseModel):
    topic: str
    level: str
    message: str


class DiscoveryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    summary: str = ""
    category: str
    url: str
    source: str
    first_seen: datetime


class RefreshResult(BaseModel):
    fetched: int
    new: int
    discovered: int = 0
    simplified: int = 0


class SubscriptionIn(BaseModel):
    target: str  # email address


class SubscriptionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    target: str
    last_sent_at: datetime | None = None


class CustomTopicIn(BaseModel):
    name: str


class CustomTopicOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class StackReportOut(BaseModel):
    topics: list[str]
    report: str
    generated_by: str
    cached: bool = False


class CompareStats(BaseModel):
    topic: str
    mentions: int
    previous_mentions: int
    growth: float
    sentiment: float
    status: str


class CompareOut(BaseModel):
    a: CompareStats
    b: CompareStats
    history_a: list[TopicHistoryPoint]
    history_b: list[TopicHistoryPoint]
    verdict: str
    generated_by: str
    cached: bool = False


class ResearchSource(BaseModel):
    title: str
    url: str
    source: str
    published: datetime | None = None


class ResearchOut(BaseModel):
    query: str
    article: str
    generated_by: str
    sources: list[ResearchSource]
    cached: bool = False


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    topic: str | None = None
    discovery_id: int | None = None


class ChatReply(BaseModel):
    reply: str
    generated_by: str


class HealthOut(BaseModel):
    status: str
    articles: int
    ai_provider: str | None
    ai_model: str | None
    ai_enabled: bool
