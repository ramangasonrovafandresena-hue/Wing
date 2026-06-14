import React from 'react';
import { useWingStore } from '../store';
import { Code, Compass, ArrowRight } from 'lucide-react';

export default function DjangoTrackerWidget() {
  const { 
    activeTab, 
    showDjangoTracker, 
    setShowDjangoTracker, 
    activeTrackerTab, 
    setActiveTrackerTab 
  } = useWingStore();

  const getDjangoUrlPattern = () => {
    switch (activeTab) {
      case 'timeline':
        return "path('timeline/', views.timeline, name='timeline')";
      case 'search':
        return "path('search/', views.search, name='search')";
      case 'inbox':
        return "path('inbox/', views.inbox, name='inbox')";
      case 'chat':
        return "path('chat/<str:username>/', views.chat, name='chat')";
      case 'profile':
        return "path('accounts/profile/', views.profile, name='profile')";
      case 'other_profile':
        return "path('profile/<int:id>/', views.other_profile, name='other_profile')";
      case 'notifications':
        return "path('notifications/', views.notifications, name='notifications')";
      default:
        return "path('', views.connexion_view, name='login')";
    }
  };

  const getFullDjangoUrls = () => {
    return `from django.urls import path
from django.conf import settings
from django.conf.urls.static import static
from . import views

urlpatterns = [
    # Page d'accueil générale / Connexion
    path('', views.connexion_view, name='login'),
    
    # Inscription
    path('accounts/register/', views.register, name='register'),
    
    # Profils et fonctionnalités
    path('accounts/profile/', views.profile, name='profile'),
    path('profile/<int:id>/', views.other_profile, name='other_profile'),
    path('search/', views.search, name='search'),
    path('timeline/', views.timeline, name='timeline'),
    path('profile/edit/', views.edit_profile, name='edit_profile'),
    path('chat/<str:username>/', views.chat, name='chat'),
    path('message/', views.message_view, name='message'),
    path('inbox/', views.inbox, name='inbox'),
    path('notifications/', views.notifications, name='notifications'),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)`;
  };

  const getDjangoModelsCode = () => {
    switch (activeTab) {
      case 'timeline':
        return `class Post(models.Model):
    pic = models.ImageField(upload_to='posts/', blank=True, null=True) 
    caption = models.CharField(blank=True, max_length=255)
    profile = models.ForeignKey(Profile, on_delete=models.CASCADE, related_name='posts')
    created_at = models.DateTimeField(auto_now_add=True)
    likes = models.ManyToManyField(User, blank=True, related_name='liked_posts')

class Comment(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    comment = models.TextField()
    date = models.DateTimeField(auto_now_add=True)`;
      case 'inbox':
      case 'chat':
        return `class ChatRoom(models.Model):
    is_group = models.BooleanField(default=False)
    name = models.CharField(max_length=255, blank=True, null=True)
    participants = models.ManyToManyField(User, related_name="chat_rooms")

class Message(models.Model):
    room = models.ForeignKey(ChatRoom, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="messages_sent")
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_seen = models.BooleanField(default=False)
    seen_at = models.DateTimeField(blank=True, null=True)`;
      case 'profile':
      case 'other_profile':
        return `class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    profile_pic = models.ImageField(blank=True, upload_to='profiles/', default='profiles/default.png')
    bio = models.TextField(blank=True, max_length=500)

class Following(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='rel_from_set')
    following = models.ForeignKey(User, on_delete=models.CASCADE, related_name='rel_to_set')`;
      case 'notifications':
        return `class Notification(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    type = models.CharField(max_length=20, choices=[
        ('LIKE_POST', 'Like Post'), ('COMMENT_POST', 'Comment Post'),
        ('FOLLOW', 'New Follow'), ('NEW_MESSAGE', 'New Message')
    ])
    from_user = models.ForeignKey(User, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, blank=True, null=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)`;
      default:
        return `# Modèles Django de l'application Wing`;
    }
  };

  const getDjangoFormsCode = () => {
    return `from django import forms
from .models import Profile, Post

class DetailsForm(forms.ModelForm):
    class Meta:
        model = Profile
        exclude = ['user']
        widgets = {
            'bio': forms.Textarea(attrs={'class': 'form-control', 'rows': 3, 'placeholder': 'Parlez-nous de vous...'}),
        }

class PostForm(forms.ModelForm):
    class Meta:
        model = Post
        exclude = ['profile', 'likes', 'created_at']
        widgets = {
            'caption': forms.TextInput(attrs={'class': 'form-control', 'placeholder': 'Exprimez-vous...'}),
        }`;
  };

  const getDjangoWebsocketCode = () => {
    return `# routing.py
from django.urls import re_path
from .consumers import ChatConsumer

websocket_urlpatterns = [
    re_path(r"ws/chat/(?P<room_id>\\w+)/$", ChatConsumer.as_asgi()),
]

# consumers.py (ChatConsumer)
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from django.contrib.auth.models import User
from .models import ChatRoom, Message
from asgiref.sync import sync_to_async

class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = self.scope["url_route"]["kwargs"]["room_id"]
        self.room_group_name = f"chat_{self.room_id}"

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        message = data.get("message")
        username = data.get("sender")

        if not message or not username: return

        await self.save_message(username, message)
        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "chat_message", "message": message, "sender": username}
        )

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            "message": event["message"], "sender": event["sender"]
        }))`;
  };

  const getDjangoTemplateCode = () => {
    switch (activeTab) {
      case 'timeline':
        return `<!-- wing_app/templates/timeline.html -->
{% extends 'base.html' %}
{% block content %}
<div class="timeline-container max-w-xl mx-auto py-6">
    <div class="bg-white rounded-lg border p-4 mb-6 shadow-sm">
        <form method="POST" enctype="multipart/form-data">
            {% csrf_token %}
            {{ post_form.caption }}
            <input type="file" name="pic" class="mt-2 text-sm text-slate-500">
            <button type="submit" class="btn btn-primary mt-3 bg-indigo-600 text-white px-4 py-1.5 rounded">Partager</button>
        </form>
    </div>
    {% for post in posts %}
        <div class="card mb-4 border rounded-lg bg-white overflow-hidden">
            <div class="header p-4 flex justify-between border-b">
                <a href="{% url 'other_profile' post.profile.id %}" class="font-bold">{{ post.profile.user.username }}</a>
            </div>
            {% if post.pic %}<img src="{{ post.pic.url }}" class="w-full">{% endif %}
            <div class="p-4">
                <p><strong>{{ post.profile.user.username }}</strong> {{ post.caption }}</p>
            </div>
        </div>
    {% endfor %}
</div>
{% endblock %}`;
      default:
        return `<!-- wing_app/templates/generic.html -->
{% extends 'base.html' %}
<!-- Django context matching tabs -->`;
    }
  };

  const getDjangoViewName = () => {
    switch (activeTab) {
      case 'timeline': return 'def timeline(request):';
      case 'search': return 'def search(request):';
      case 'inbox': return 'def inbox(request):';
      case 'chat': return 'def chat(request, username):';
      case 'profile': return 'def profile(request):';
      case 'other_profile': return 'def other_profile(request, id):';
      case 'notifications': return 'def notifications(request):';
      default: return 'django_views';
    }
  };

  const getDjangoViewCode = () => {
    switch (activeTab) {
      case 'timeline':
        return `@login_required
def timeline(request):
    posts = Post.objects.all().order_by('-created_at').select_related('profile__user')
    if request.method == "POST":
        form = PostForm(request.POST, request.FILES)
        if form.is_valid():
            post = form.save(commit=false)
            post.profile = request.user.profile
            post.save()
            return redirect('timeline')
    return render(request, 'timeline.html', {"posts": posts})`;
      case 'chat':
        return `@login_required
def chat(request, username):
    partner = get_object_or_404(User, username=username)
    room = get_or_create_private_room(request.user, partner)
    messages = room.messages.all().order_by('created_at').select_related('sender')
    return render(request, "chat.html", {"room": room, "messages": messages})`;
      case 'inbox':
        return `@login_required
def inbox(request):
    rooms = ChatRoom.objects.filter(participants=request.user).annotate(
        last_msg_time=Max("messages__created_at")
    ).order_by("-last_msg_time").prefetch_related('participants')
    return render(request, "inbox.html", {"rooms": rooms})`;
      default:
        return `@login_required\ndef generic_view(request):\n    return render(request, "generic.html")`;
    }
  };

  return (
    <div className="bg-slate-900 text-slate-300 rounded-3xl p-5 shadow-inner border border-slate-800 relative overflow-hidden select-none">
      <div className="flex items-center justify-between mb-3.5 relative z-10">
        <span className="text-[10px] bg-amber-500/15 text-amber-400 font-extrabold uppercase px-3 py-1.5 rounded-xl border border-amber-500/20 flex items-center gap-1.5">
          <Code className="w-3.5 h-3.5" />
          Mapping Architecture Django
        </span>
        <button 
          onClick={() => setShowDjangoTracker(!showDjangoTracker)}
          className="text-xs text-slate-400 hover:text-white underline cursor-pointer bg-transparent border-0 font-semibold"
        >
          {showDjangoTracker ? 'Réduire' : 'Déplier'}
        </button>
      </div>
      
      <p className="text-xs text-slate-400 mb-4 leading-relaxed relative z-10">
        Wing intègre une modélisation parallèle de l'architecture Python back-end pour s'intégrer nativement avec Django REST framework et PostgreSQL/Redis de manière modulaire :
      </p>

      {showDjangoTracker && (
        <div className="space-y-4 relative z-10">
          {/* Tabs header */}
          <div className="flex flex-wrap border-b border-slate-800 text-[10px] uppercase tracking-widest font-black gap-x-1.5 gap-y-1.5">
            {[
              { id: 'views', label: 'views.py', color: 'border-amber-500 text-amber-500' },
              { id: 'urls', label: 'Route active', color: 'border-cyan-500 text-cyan-500' },
              { id: 'models', label: 'models.py', color: 'border-emerald-500 text-emerald-500' },
              { id: 'forms', label: 'forms.py', color: 'border-amber-400 text-amber-500' },
              { id: 'websockets', label: 'Consumers', color: 'border-pink-500 text-pink-500' },
              { id: 'templates', label: 'HTML Templates', color: 'border-sky-500 text-sky-500' },
              { id: 'full_urls', label: 'urls.py (Complet)', color: 'border-violet-500 text-violet-500' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTrackerTab(tab.id as any)}
                className={`pb-2 px-1 text-[9px] cursor-pointer border-b-2 transition-all bg-transparent border-0 ${
                  activeTrackerTab === tab.id
                    ? tab.color
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTrackerTab === 'views' && (
            <div className="space-y-1">
              <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Contrôleur actif : {getDjangoViewName()}
              </span>
              <pre className="font-mono text-[10px] text-amber-300 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800 select-all max-h-[180px] overflow-y-auto">
                {getDjangoViewCode()}
              </pre>
            </div>
          )}

          {activeTrackerTab === 'urls' && (
            <div className="space-y-1">
              <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Configuration de routage :
              </span>
              <pre className="font-mono text-[10px] text-cyan-300 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800 select-all">
                {getDjangoUrlPattern()}
              </pre>
            </div>
          )}

          {activeTrackerTab === 'models' && (
            <div className="space-y-1">
              <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Schémas relationnels PostgreSQL :
              </span>
              <pre className="font-mono text-[10px] text-emerald-300 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800 select-all max-h-[180px] overflow-y-auto">
                {getDjangoModelsCode()}
              </pre>
            </div>
          )}

          {activeTrackerTab === 'forms' && (
            <div className="space-y-1">
              <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Formulaires de saisie Django :
              </span>
              <pre className="font-mono text-[10px] text-amber-200 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800 select-all max-h-[180px] overflow-y-auto">
                {getDjangoFormsCode()}
              </pre>
            </div>
          )}

          {activeTrackerTab === 'websockets' && (
            <div className="space-y-1">
              <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Gestionnaire de paquets en temps réel (Channels) :
              </span>
              <pre className="font-mono text-[10px] text-pink-300 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800 select-all max-h-[180px] overflow-y-auto">
                {getDjangoWebsocketCode()}
              </pre>
            </div>
          )}

          {activeTrackerTab === 'templates' && (
            <div className="space-y-1">
              <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Génération de gabarit côté serveur :
              </span>
              <pre className="font-mono text-[10px] text-sky-300 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800 select-all max-h-[180px] overflow-y-auto">
                {getDjangoTemplateCode()}
              </pre>
            </div>
          )}

          {activeTrackerTab === 'full_urls' && (
            <div className="space-y-1">
              <span className="block text-[9px] text-slate-500 font-extrabold uppercase tracking-widest">
                Fichier de routage général /urls.py :
              </span>
              <pre className="font-mono text-[10px] text-indigo-300 bg-slate-950 p-3.5 rounded-xl overflow-x-auto leading-relaxed border border-slate-800 select-all max-h-[180px] overflow-y-auto">
                {getFullDjangoUrls()}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
