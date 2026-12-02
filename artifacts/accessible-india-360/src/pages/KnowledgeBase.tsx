import { useState, useMemo } from "react";
import { useListKnowledgeBase } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Search, Book, ExternalLink, AlertCircle } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { useLanguage } from "@/lib/language";

export default function KnowledgeBase() {
  const { t } = useLanguage();
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 300);

  const { data: articles, isLoading, isError } = useListKnowledgeBase({
    q: debouncedSearch || undefined,
  });

  const categories = useMemo(() => {
    if (!articles) return [];
    return Array.from(new Set(articles.map((a) => a.category)));
  }, [articles]);

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filteredArticles = useMemo(() => {
    if (!articles) return [];
    if (!selectedCategory) return articles;
    return articles.filter((a) => a.category === selectedCategory);
  }, [articles, selectedCategory]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto w-full">
      <div className="space-y-4">
        <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground">{t("Knowledge Base")}</h1>
        <p className="text-muted-foreground text-lg max-w-2xl">
          {t("Guidance on accessibility standards, how to map effectively, and resources for advocating for inclusive infrastructure.")}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t("Search guidelines, standards...")}
            aria-label={t("Search guidelines, standards...")}
            className="pl-10 h-12 rounded-xl border-border shadow-xs text-base"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <Badge 
            variant={selectedCategory === null ? "default" : "outline"} 
            className="rounded-lg px-3 py-1.5 cursor-pointer text-sm font-medium"
            onClick={() => setSelectedCategory(null)}
          >
            {t("All")}
          </Badge>
          {categories.map((cat) => (
            <Badge 
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              className="rounded-lg px-3 py-1.5 cursor-pointer text-sm font-medium"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Badge>
          ))}
        </div>
      </div>

      {isError ? (
        <div className="flex flex-col items-center justify-center min-h-[30vh] text-center space-y-4 border rounded-2xl bg-muted/30">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <h2 className="text-xl font-bold">{t("Failed to load articles")}</h2>
          <p className="text-muted-foreground">{t("Please try again later.")}</p>
        </div>
      ) : isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-48 rounded-2xl" />
          ))}
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[30vh] text-center space-y-4 border border-dashed rounded-2xl bg-muted/30">
          <Book className="h-12 w-12 text-muted-foreground/50" />
          <h2 className="text-xl font-bold">{t("No articles found")}</h2>
          <p className="text-muted-foreground">{t("Try adjusting your search terms or category.")}</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {filteredArticles.map((article) => (
            <Card key={article.id} className="rounded-2xl border-border shadow-sm flex flex-col hover-elevate transition-all group">
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="secondary" className="rounded-md font-medium text-xs">
                    {article.category}
                  </Badge>
                  <ExternalLink className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
                <CardTitle className="font-display text-xl leading-tight group-hover:text-primary transition-colors">
                  {article.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between">
                <p className="text-muted-foreground text-sm leading-relaxed mb-4">
                  {article.summary}
                </p>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {t("Source")}: {article.source}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}